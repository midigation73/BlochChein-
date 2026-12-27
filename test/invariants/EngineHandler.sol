// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {AutonomousProfitEngine} from "../../contracts/AutonomousProfitEngine.sol";
import {IERC20} from "../../contracts/interfaces/IERC20.sol";

contract MockERC20 is IERC20 {
    string public name = "Mock Asset";
    string public symbol = "MCK";
    uint8 public decimals = 18;
    mapping(address => uint256) public override balanceOf;
    mapping(address => mapping(address => uint256)) public override allowance;
    uint256 public override totalSupply;

    function mint(address to, uint256 amount) external {
        balanceOf[to] += amount;
        totalSupply += amount;
        emit Transfer(address(0), to, amount);
    }

    function transfer(address to, uint256 value) external override returns (bool) {
        require(balanceOf[msg.sender] >= value, "Insufficient balance");
        balanceOf[msg.sender] -= value;
        balanceOf[to] += value;
        emit Transfer(msg.sender, to, value);
        return true;
    }

    function approve(address spender, uint256 value) external override returns (bool) {
        allowance[msg.sender][spender] = value;
        emit Approval(msg.sender, spender, value);
        return true;
    }

    function transferFrom(address from, address to, uint256 value) external override returns (bool) {
        require(balanceOf[from] >= value, "Insufficient balance");
        if (allowance[from][msg.sender] != type(uint256).max) {
            require(allowance[from][msg.sender] >= value, "Insufficient allowance");
            allowance[from][msg.sender] -= value;
        }
        balanceOf[from] -= value;
        balanceOf[to] += value;
        emit Transfer(from, to, value);
        return true;
    }
}

contract EngineHandler {
    AutonomousProfitEngine public immutable engine;
    MockERC20 public immutable testToken;
    address public immutable coldVault;
    address public immutable botHotWallet;

    uint256 public ghostTotalSimulatedSweeps;
    uint256 public ghostConsecutiveFailuresRecorded;
    bool public ghostHasTrippedCircuitBreaker;

    constructor(
        AutonomousProfitEngine _engine,
        MockERC20 _token,
        address _coldVault,
        address _botHotWallet
    ) {
        engine = _engine;
        testToken = _token;
        coldVault = _coldVault;
        botHotWallet = _botHotWallet;
    }

    /// @notice Simulates an execution failure event from the bot
    function recordFailure(uint256 seed) external {
        string memory reason = seed % 2 == 0 ? "SLIPPAGE_DEVIATION" : "UNPROFITABLE_SIMULATION";
        
        try engine.recordExecutionFailure(reason) {
            ghostConsecutiveFailuresRecorded = engine.consecutiveFailures();
        } catch {
            // Expected to revert and pause if trips
            if (engine.consecutiveFailures() >= 3 || engine.paused()) {
                ghostHasTrippedCircuitBreaker = true;
            }
        }
    }

    /// @notice Simulates emergency manual sweep
    function simulateEmergencySweep(uint256 amount) external {
        amount = bound(amount, 1, 1_000_000 ether);
        testToken.mint(address(engine), amount);

        // Emergency sweep must transfer 100% to cold vault
        engine.emergencySweep(address(testToken));
        ghostTotalSimulatedSweeps += amount;
    }

    function bound(uint256 x, uint256 min, uint256 max) internal pure returns (uint256) {
        if (x < min) return min;
        if (x > max) return max;
        return x;
    }
}
