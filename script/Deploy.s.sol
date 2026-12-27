// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {AutonomousProfitEngine} from "../contracts/AutonomousProfitEngine.sol";

interface Vm {
    function startBroadcast() external;
    function startBroadcast(uint256 privateKey) external;
    function stopBroadcast() external;
    function envAddress(string calldata name) external view returns (address);
    function envUint(string calldata name) external view returns (uint256);
}

contract DeployAutonomousProfitEngine {
    Vm constant vm = Vm(address(bytes20(uint160(uint256(keccak256("hevm cheat code"))))));

    function run() external returns (AutonomousProfitEngine engine) {
        // Retrieve addresses from environment or encrypted keystore injection
        address coldVault = vm.envAddress("SAFE_COLD_VAULT_ADDRESS");
        address botHotWallet = vm.envAddress("BOT_HOT_WALLET_ADDRESS");
        address governanceOwner = vm.envAddress("GOVERNANCE_OWNER_ADDRESS");
        uint256 gasThreshold = vm.envUint("MIN_BOT_GAS_THRESHOLD_WEI");

        // Primary pool addresses (e.g. Arbitrum / Mainnet defaults)
        address aaveV3Pool = vm.envAddress("AAVE_V3_POOL_ADDRESS");
        address morphoBlue = vm.envAddress("MORPHO_BLUE_ADDRESS");
        address uniswapV3Router = vm.envAddress("UNISWAP_V3_ROUTER_ADDRESS");

        vm.startBroadcast();

        // 1. Deploy the Engine
        engine = new AutonomousProfitEngine(
            governanceOwner,
            coldVault,
            botHotWallet,
            gasThreshold
        );

        // 2. Whitelist Flash Loan Providers
        if (aaveV3Pool != address(0)) {
            engine.whitelistFlashPool(aaveV3Pool, true);
        }
        if (morphoBlue != address(0)) {
            engine.whitelistFlashPool(morphoBlue, true);
        }

        // 3. Whitelist DEX Routers
        if (uniswapV3Router != address(0)) {
            engine.whitelistRouter(uniswapV3Router, true);
        }

        vm.stopBroadcast();
    }
}
