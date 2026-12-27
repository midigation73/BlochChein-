// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {AutonomousProfitEngine} from "../../contracts/AutonomousProfitEngine.sol";
import {EngineHandler, MockERC20} from "./EngineHandler.sol";

interface VmTest {
    function prank(address) external;
    function deal(address, uint256) external;
    function targetContract(address) external;
}

contract EngineInvariantsTest {
    VmTest constant vm = VmTest(address(bytes20(uint160(uint256(keccak256("hevm cheat code"))))));

    AutonomousProfitEngine public engine;
    MockERC20 public token;
    EngineHandler public handler;

    address public coldVault = address(0xCAFE);
    address public botHotWallet = address(0xB07);
    address public owner = address(this);
    uint256 public constant GAS_THRESHOLD = 0.05 ether;

    function setUp() public {
        // Fund hot wallet with starting gas
        vm.deal(botHotWallet, 10 ether);

        token = new MockERC20();
        engine = new AutonomousProfitEngine(
            owner,
            coldVault,
            botHotWallet,
            GAS_THRESHOLD
        );

        handler = new EngineHandler(engine, token, coldVault, botHotWallet);

        // Authorize handler to simulate bot actions
        engine.setBotHotWallet(address(handler));

        vm.targetContract(address(handler));
    }

    /// @notice INVARIANT 1: ZERO PERMANENT TOKEN BALANCE
    /// The profit engine contract must NEVER retain permanent token balances.
    /// All funds must sweep to the Safe cold vault.
    function invariant_zeroPermanentBalance() public view {
        uint256 engineTokenBalance = token.balanceOf(address(engine));
        require(engineTokenBalance == 0, "Invariant Violation: Engine retained token balance!");
    }

    /// @notice INVARIANT 2: CONSECUTIVE FAILURE BOUND & PAUSE
    /// If consecutiveFailures >= 3, the engine MUST be paused.
    function invariant_consecutiveFailuresPauseCircuitBreaker() public view {
        if (engine.consecutiveFailures() >= 3) {
            require(engine.paused(), "Invariant Violation: Circuit breaker failed to pause after 3 failures!");
        }
    }

    /// @notice INVARIANT 3: SOLVENCY & COLD VAULT MONOTONICITY
    /// The cold vault balance must equal or exceed total simulated sweeps.
    function invariant_coldVaultSolvency() public view {
        uint256 vaultBalance = token.balanceOf(coldVault);
        require(
            vaultBalance >= handler.ghostTotalSimulatedSweeps(),
            "Invariant Violation: Cold vault balance desynchronized from swept profits!"
        );
    }
}
