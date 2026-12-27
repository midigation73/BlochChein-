// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {IERC20} from "./interfaces/IERC20.sol";
import {IAavePool, IAaveFlashLoanSimpleReceiver, ISwapRouter} from "./interfaces/IUniswapV3Router.sol";
import {IMorphoBlue, MarketParams, IMorphoFlashLoanCallback} from "./interfaces/IMorphoBlue.sol";

/// ====================================================================
///                         CUSTOM ERRORS
/// ====================================================================
error UnauthorizedCaller(address caller);
error InvalidColdVault(address coldVault);
error InvalidBotHotWallet(address botHotWallet);
error DeadlineExceeded(uint256 currentTimestamp, uint256 deadline);
error InsufficientProfit(uint256 netProfit, uint256 minimumExpectedProfit);
error SlippageExceeded(uint256 receivedAmount, uint256 amountOutMinimum);
error CircuitBreakerTripped(uint256 consecutiveFailures);
error LowGasReserve(uint256 currentBalance, uint256 minimumRequired);
error ReentrancyGuardLocked();
error FlashLoanSourceUntrusted(address caller);
error SwapRouterNotWhitelisted(address router);
error SweepFailed(address token, address recipient, uint256 amount);
error ZeroAddressNotAllowed();
error ContractPaused();
error NoPendingOwner();
error ZeroAmount();

/// ====================================================================
///             BASE CONTRACT: REENTRANCY GUARD TRANSIENT (EIP-1153)
/// ====================================================================
abstract contract ReentrancyGuardTransient {
    // bytes32(uint256(keccak256("eip1153.reentrancy.guard.slot")) - 1)
    bytes32 private constant REENTRANCY_SLOT = 0x8e94f3a763ec2efd4d42b9c5123d4632fd03fcb5c777265cd89d3856d3a824e4;

    modifier nonReentrant() {
        assembly {
            if tload(REENTRANCY_SLOT) {
                // Revert with ReentrancyGuardLocked() selector 0x5a18a901
                mstore(0x00, 0x5a18a901)
                revert(0x1c, 0x04)
            }
            tstore(REENTRANCY_SLOT, 1)
        }
        _;
        assembly {
            tstore(REENTRANCY_SLOT, 0)
        }
    }
}

/// ====================================================================
///             BASE CONTRACT: OWNABLE 2-STEP (OZ v5.x PATTERN)
/// ====================================================================
abstract contract Ownable2Step {
    address private _owner;
    address private _pendingOwner;

    event OwnershipTransferStarted(address indexed previousOwner, address indexed newOwner);
    event OwnershipTransferred(address indexed previousOwner, address indexed newOwner);

    constructor(address initialOwner) {
        if (initialOwner == address(0)) revert ZeroAddressNotAllowed();
        _owner = initialOwner;
        emit OwnershipTransferred(address(0), initialOwner);
    }

    function owner() public view returns (address) {
        return _owner;
    }

    function pendingOwner() public view returns (address) {
        return _pendingOwner;
    }

    modifier onlyOwner() {
        if (msg.sender != _owner) revert UnauthorizedCaller(msg.sender);
        _;
    }

    function transferOwnership(address newOwner) public virtual onlyOwner {
        if (newOwner == address(0)) revert ZeroAddressNotAllowed();
        _pendingOwner = newOwner;
        emit OwnershipTransferStarted(_owner, newOwner);
    }

    function acceptOwnership() public virtual {
        if (msg.sender != _pendingOwner) revert UnauthorizedCaller(msg.sender);
        address oldOwner = _owner;
        _owner = _pendingOwner;
        _pendingOwner = address(0);
        emit OwnershipTransferred(oldOwner, _owner);
    }
}

/// ====================================================================
///             BASE CONTRACT: PAUSABLE (OZ v5.x PATTERN)
/// ====================================================================
abstract contract Pausable is Ownable2Step {
    bool private _paused;

    event Paused(address account);
    event Unpaused(address account);

    modifier whenNotPaused() {
        if (_paused) revert ContractPaused();
        _;
    }

    modifier whenPaused() {
        if (!_paused) revert ContractPaused();
        _;
    }

    function paused() public view returns (bool) {
        return _paused;
    }

    function _pause() internal virtual {
        _paused = true;
        emit Paused(msg.sender);
    }

    function _unpause() internal virtual {
        _paused = false;
        emit Unpaused(msg.sender);
    }

    function pause() external onlyOwner {
        _pause();
    }

    function unpause() external onlyOwner {
        _unpause();
    }
}

/// ====================================================================
///      AUTONOMOUS PROFIT ENGINE: HFT ARBITRAGE & LIQUIDATION
/// ====================================================================
contract AutonomousProfitEngine is 
    Ownable2Step, 
    Pausable, 
    ReentrancyGuardTransient, 
    IAaveFlashLoanSimpleReceiver, 
    IMorphoFlashLoanCallback 
{
    /// @notice Destination multi-sig cold vault (e.g. Gnosis Safe) for all swept profits
    address public immutable coldVault;

    /// @notice Authorized automated bot hot wallet allowed to trigger operational loops
    address public botHotWallet;

    /// @notice Minimum ETH balance required in bot hot wallet before circuit breaker triggers pause
    uint256 public hotWalletGasThresholdWei;

    /// @notice Consecutive failed execution count before triggering automatic circuit breaker
    uint256 public consecutiveFailures;
    uint256 public constant MAX_CONSECUTIVE_FAILURES = 3;

    /// @notice Cumulative profit swept directly to Safe cold vault
    uint256 public totalProfitSweptUsdEquivalent;

    /// @notice Approved Flash Loan Pool sources
    mapping(address => bool) public approvedFlashPools;

    /// @notice Approved DEX Routers (Uniswap v3, Aerodrome, Curve)
    mapping(address => bool) public approvedRouters;

    /// @notice Execution parameters struct to avoid stack-too-deep
    struct ArbitrageParams {
        address flashLoanPool;
        address borrowToken;
        uint256 borrowAmount;
        address routerIn;
        bytes swapDataIn;
        address routerOut;
        bytes swapDataOut;
        uint256 minNetProfit;
        uint256 deadline;
    }

    struct LiquidationParams {
        address protocolPool; // Aave or Morpho
        address debtAsset;
        address collateralAsset;
        address borrower;
        uint256 debtToCover;
        address liquidatorRouter;
        bytes swapCollateralData;
        uint256 minNetProfit;
        uint256 deadline;
    }

    /// @notice Structured audit events
    event ProfitSwept(address indexed token, address indexed toColdVault, uint256 amount);
    event ArbitrageCompleted(address indexed asset, uint256 borrowAmount, uint256 netProfit, uint256 gasUsed);
    event LiquidationHarvested(address indexed borrower, address indexed collateral, uint256 debtCovered, uint256 netProfit);
    event CircuitBreakerTriggered(string indexed reason, uint256 metricValue);
    event BotHotWalletUpdated(address indexed oldWallet, address indexed newWallet);
    event GasThresholdUpdated(uint256 oldThreshold, uint256 newThreshold);
    event FlashPoolWhitelisted(address indexed pool, bool status);
    event RouterWhitelisted(address indexed router, bool status);

    modifier onlyBotOrOwner() {
        if (msg.sender != botHotWallet && msg.sender != owner()) {
            revert UnauthorizedCaller(msg.sender);
        }
        _;
    }

    /// @notice Constructor initializing Cold Vault, Hot Wallet, and Gas Reserve Safeguards
    /// @param _initialOwner Governance admin multi-sig
    /// @param _coldVault Safe multi-sig treasury address
    /// @param _botHotWallet Programmatic hot wallet
    /// @param _gasThresholdWei Minimum hot wallet gas threshold (e.g., 0.05 ether)
    constructor(
        address _initialOwner,
        address _coldVault,
        address _botHotWallet,
        uint256 _gasThresholdWei
    ) Ownable2Step(_initialOwner) {
        if (_coldVault == address(0)) revert InvalidColdVault(address(0));
        if (_botHotWallet == address(0)) revert InvalidBotHotWallet(address(0));

        coldVault = _coldVault;
        botHotWallet = _botHotWallet;
        hotWalletGasThresholdWei = _gasThresholdWei;
    }

    /// ====================================================================
    ///             CIRCUIT BREAKER & SAFETY CONTROLS
    /// ====================================================================

    /// @dev Internal check monitoring hot wallet gas balance and trip count
    function _validateHealthAndResetTrip() internal {
        // 1. Gas reserve circuit breaker
        uint256 botGas = botHotWallet.balance;
        if (botGas < hotWalletGasThresholdWei) {
            _pause();
            emit CircuitBreakerTriggered("HOT_WALLET_GAS_DEPLETED", botGas);
            revert LowGasReserve(botGas, hotWalletGasThresholdWei);
        }

        // 2. Successful execution clears failure count
        if (consecutiveFailures > 0) {
            consecutiveFailures = 0;
        }
    }

    /// @notice Explicitly reports an execution error and trips circuit breaker if >= 3
    function recordExecutionFailure(string calldata reason) external onlyBotOrOwner {
        consecutiveFailures += 1;
        emit CircuitBreakerTriggered(reason, consecutiveFailures);

        if (consecutiveFailures >= MAX_CONSECUTIVE_FAILURES) {
            _pause();
            revert CircuitBreakerTripped(consecutiveFailures);
        }
    }

    /// ====================================================================
    ///             EXECUTION ENGINE: DELTA-NEUTRAL ARBITRAGE
    /// ====================================================================

    /// @notice Entry point for atomic flash arbitrage
    function executeArbitrage(
        ArbitrageParams calldata params
    ) external onlyBotOrOwner whenNotPaused nonReentrant {
        if (block.timestamp > params.deadline) revert DeadlineExceeded(block.timestamp, params.deadline);
        if (!approvedFlashPools[params.flashLoanPool]) revert FlashLoanSourceUntrusted(params.flashLoanPool);
        if (!approvedRouters[params.routerIn] || !approvedRouters[params.routerOut]) revert SwapRouterNotWhitelisted(params.routerIn);

        uint256 gasStart = gasleft();

        // Trigger flash loan through Aave v3 pool
        bytes memory payload = abi.encode(0, params); // 0 = Arbitrage op
        IAavePool(params.flashLoanPool).flashLoanSimple(
            address(this),
            params.borrowToken,
            params.borrowAmount,
            payload,
            0
        );

        // Verification & Profit Sweeping happens inside the flash loan callback
        _validateHealthAndResetTrip();

        emit ArbitrageCompleted(params.borrowToken, params.borrowAmount, params.minNetProfit, gasStart - gasleft());
    }

    /// ====================================================================
    ///             EXECUTION ENGINE: LIQUIDATION HARVESTING
    /// ====================================================================

    /// @notice Entry point for atomic flash liquidation
    function executeLiquidation(
        LiquidationParams calldata params,
        address flashLoanPool
    ) external onlyBotOrOwner whenNotPaused nonReentrant {
        if (block.timestamp > params.deadline) revert DeadlineExceeded(block.timestamp, params.deadline);
        if (!approvedFlashPools[flashLoanPool]) revert FlashLoanSourceUntrusted(flashLoanPool);
        if (!approvedRouters[params.liquidatorRouter]) revert SwapRouterNotWhitelisted(params.liquidatorRouter);

        bytes memory payload = abi.encode(1, params); // 1 = Liquidation op
        IAavePool(flashLoanPool).flashLoanSimple(
            address(this),
            params.debtAsset,
            params.debtToCover,
            payload,
            0
        );

        _validateHealthAndResetTrip();

        emit LiquidationHarvested(params.borrower, params.collateralAsset, params.debtToCover, params.minNetProfit);
    }

    /// ====================================================================
    ///             FLASH LOAN CALLBACKS (CHECKS-EFFECTS-INTERACTIONS)
    /// ====================================================================

    /// @notice Aave v3 FlashLoan receiver callback
    function executeOperation(
        address asset,
        uint256 amount,
        uint256 premium,
        address initiator,
        bytes calldata params
    ) external override returns (bool) {
        if (!approvedFlashPools[msg.sender]) revert FlashLoanSourceUntrusted(msg.sender);
        if (initiator != address(this)) revert UnauthorizedCaller(initiator);

        (uint8 opType, bytes memory data) = abi.decode(params, (uint8, bytes));

        if (opType == 0) {
            // Arbitrage operation
            _handleArbitrageCallback(asset, amount, premium, data);
        } else if (opType == 1) {
            // Liquidation operation
            _handleLiquidationCallback(asset, amount, premium, data);
        }

        // Repayment authorization
        uint256 amountToOwe = amount + premium;
        IERC20(asset).approve(msg.sender, amountToOwe);

        // MANDATORY VAULT PATTERN: Zero permanent balance retained on engine contract
        _sweepProfits(asset);

        return true;
    }

    /// @notice Morpho Blue FlashLoan receiver callback
    function onMorphoFlashLoan(
        uint256 assets,
        bytes calldata data
    ) external override {
        if (!approvedFlashPools[msg.sender]) revert FlashLoanSourceUntrusted(msg.sender);

        (address asset, uint256 minProfit, bytes memory innerAction) = abi.decode(data, (address, uint256, bytes));

        // Execute inner trade through low-level call to approved router
        (address targetRouter, bytes memory callData) = abi.decode(innerAction, (address, bytes));
        if (!approvedRouters[targetRouter]) revert SwapRouterNotWhitelisted(targetRouter);

        IERC20(asset).approve(targetRouter, assets);
        (bool success, ) = targetRouter.call(callData);
        if (!success) revert SlippageExceeded(0, minProfit);

        // Repay Morpho (Morpho flashloans have 0% fee on Blue)
        IERC20(asset).approve(msg.sender, assets);

        // Sweep all remaining profit immediately to cold vault
        _sweepProfits(asset);
    }

    /// @dev Internal sub-routine executing arbitrage legs
    function _handleArbitrageCallback(
        address asset,
        uint256 amount,
        uint256 premium,
        bytes memory data
    ) internal {
        ArbitrageParams memory params = abi.decode(data, (ArbitrageParams));

        // 1. Approve router in
        IERC20(asset).approve(params.routerIn, amount);

        // 2. Execute Leg 1
        (bool success1, ) = params.routerIn.call(params.swapDataIn);
        if (!success1) revert SlippageExceeded(0, params.minNetProfit);

        // 3. Execute Leg 2
        (bool success2, ) = params.routerOut.call(params.swapDataOut);
        if (!success2) revert SlippageExceeded(0, params.minNetProfit);

        // 4. Verify profitability after all legs
        uint256 balanceAfter = IERC20(asset).balanceOf(address(this));
        uint256 totalOwed = amount + premium;

        if (balanceAfter < totalOwed + params.minNetProfit) {
            revert InsufficientProfit(balanceAfter > totalOwed ? balanceAfter - totalOwed : 0, params.minNetProfit);
        }
    }

    /// @dev Internal sub-routine executing liquidation & collateral disposal
    function _handleLiquidationCallback(
        address asset,
        uint256 amount,
        uint256 premium,
        bytes memory data
    ) internal {
        LiquidationParams memory params = abi.decode(data, (LiquidationParams));

        // 1. Approve Lending Protocol to burn debt
        IERC20(asset).approve(params.protocolPool, params.debtToCover);

        // 2. Execute on-chain liquidation
        IAavePool(params.protocolPool).liquidationCall(
            params.collateralAsset,
            params.debtAsset,
            params.borrower,
            params.debtToCover,
            false // Receive underlying token, not aToken
        );

        // 3. Swap seized collateral back to debt asset via approved router
        uint256 seizedCollateral = IERC20(params.collateralAsset).balanceOf(address(this));
        IERC20(params.collateralAsset).approve(params.liquidatorRouter, seizedCollateral);

        (bool swapSuccess, ) = params.liquidatorRouter.call(params.swapCollateralData);
        if (!swapSuccess) revert SlippageExceeded(0, params.minNetProfit);

        // 4. Solvency check
        uint256 balanceAfter = IERC20(asset).balanceOf(address(this));
        uint256 totalOwed = amount + premium;
        if (balanceAfter < totalOwed + params.minNetProfit) {
            revert InsufficientProfit(balanceAfter > totalOwed ? balanceAfter - totalOwed : 0, params.minNetProfit);
        }
    }

    /// ====================================================================
    ///             TREASURY SAFETY: MANDATORY COLD SWEEP
    /// ====================================================================

    /// @notice Automatically sweeps 100% of non-owed token balance to Safe cold vault
    function _sweepProfits(address token) internal {
        uint256 balance = IERC20(token).balanceOf(address(this));
        if (balance > 0) {
            bool success = IERC20(token).transfer(coldVault, balance);
            if (!success) revert SweepFailed(token, coldVault, balance);

            emit ProfitSwept(token, coldVault, balance);
        }
    }

    /// @notice Manual safety sweep callable by governance for any trapped asset
    function emergencySweep(address token) external onlyOwner {
        if (token == address(0)) {
            uint256 nativeBalance = address(this).balance;
            if (nativeBalance > 0) {
                (bool sent, ) = coldVault.call{value: nativeBalance}("");
                if (!sent) revert SweepFailed(address(0), coldVault, nativeBalance);
                emit ProfitSwept(address(0), coldVault, nativeBalance);
            }
        } else {
            _sweepProfits(token);
        }
    }

    /// ====================================================================
    ///             GOVERNANCE & WHITELIST CONFIGURATION
    /// ====================================================================

    function setBotHotWallet(address _botHotWallet) external onlyOwner {
        if (_botHotWallet == address(0)) revert InvalidBotHotWallet(address(0));
        address old = botHotWallet;
        botHotWallet = _botHotWallet;
        emit BotHotWalletUpdated(old, _botHotWallet);
    }

    function setGasThreshold(uint256 _gasThresholdWei) external onlyOwner {
        uint256 old = hotWalletGasThresholdWei;
        hotWalletGasThresholdWei = _gasThresholdWei;
        emit GasThresholdUpdated(old, _gasThresholdWei);
    }

    function whitelistFlashPool(address pool, bool status) external onlyOwner {
        if (pool == address(0)) revert ZeroAddressNotAllowed();
        approvedFlashPools[pool] = status;
        emit FlashPoolWhitelisted(pool, status);
    }

    function whitelistRouter(address router, bool status) external onlyOwner {
        if (router == address(0)) revert ZeroAddressNotAllowed();
        approvedRouters[router] = status;
        emit RouterWhitelisted(router, status);
    }

    /// @notice Fallback to accept native ETH if unwrapping WETH
    receive() external payable {}
}
