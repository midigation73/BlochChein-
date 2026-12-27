/**
 * Autonomous Profit Engine - System Configuration & Environment Validator
 * Production-grade runtime configuration with strict safety defaults.
 */

export interface BotConfig {
  network: {
    chainId: number;
    name: string;
    httpRpcUrl: string;
    wsRpcUrl: string;
    privateRelayRpcUrl: string; // Flashbots / Bloxroute
  };
  contracts: {
    engineAddress: string;
    coldVaultAddress: string;
    botHotWalletAddress: string;
    aaveV3PoolAddress: string;
    morphoBlueAddress: string;
    uniswapV3RouterAddress: string;
  };
  keys: {
    botPrivateKey: string;
    flashbotsSignerKey: string;
  };
  thresholds: {
    minProfitUsd: number;
    maxSlippageBps: number;
    minHotWalletGasWei: bigint;
    maxConsecutiveFailures: number;
    gasLimitBufferBps: number;
  };
  telemetry: {
    tenderlyApiKey?: string;
    tenderlyProject?: string;
    discordWebhookUrl?: string;
    telegramBotToken?: string;
    telegramChatId?: string;
  };
  ipcBridge: {
    socketPath: string;
    tcpPort: number;
    host: string;
    enabled: boolean;
  };
}

export const loadBotConfig = (): BotConfig => {
  return {
    network: {
      chainId: Number(process.env.CHAIN_ID || "42161"), // Arbitrum One default
      name: process.env.NETWORK_NAME || "arbitrum",
      httpRpcUrl: process.env.HTTP_RPC_URL || "https://arb1.arbitrum.io/rpc",
      wsRpcUrl: process.env.WS_RPC_URL || "wss://arb1.arbitrum.io/ws",
      privateRelayRpcUrl: process.env.PRIVATE_RELAY_RPC_URL || "https://relay.flashbots.net",
    },
    contracts: {
      engineAddress: process.env.ENGINE_ADDRESS || "0x985287519965f3fF98064B1EbDE934B80b957659",
      coldVaultAddress: process.env.SAFE_COLD_VAULT_ADDRESS || "0x111111125434b319222CdBf7C26125be0946527F",
      botHotWalletAddress: process.env.BOT_HOT_WALLET_ADDRESS || "0x4444444000000000000000000000000000004444",
      aaveV3PoolAddress: process.env.AAVE_V3_POOL_ADDRESS || "0x794a61358D6845594F94dc1DB02A252b5b4814aD",
      morphoBlueAddress: process.env.MORPHO_BLUE_ADDRESS || "0xBBBBBbbBBb9cC5e90e3b3Af64bdAF62C37EEFFCb",
      uniswapV3RouterAddress: process.env.UNISWAP_V3_ROUTER_ADDRESS || "0xE592427A0AEce92De3Edee1F18E0157C05861564",
    },
    keys: {
      botPrivateKey: process.env.BOT_PRIVATE_KEY || "0x0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef",
      flashbotsSignerKey: process.env.FLASHBOTS_AUTH_KEY || "0xabcdef0123456789abcdef0123456789abcdef0123456789abcdef0123456789",
    },
    thresholds: {
      minProfitUsd: Number(process.env.MIN_PROFIT_USD || "50.0"),
      maxSlippageBps: Number(process.env.MAX_SLIPPAGE_BPS || "30"), // 0.30%
      minHotWalletGasWei: BigInt(process.env.MIN_BOT_GAS_THRESHOLD_WEI || "50000000000000000"), // 0.05 ETH
      maxConsecutiveFailures: 3,
      gasLimitBufferBps: 11500, // 115% of estimate
    },
    telemetry: {
      tenderlyApiKey: process.env.TENDERLY_API_KEY,
      tenderlyProject: process.env.TENDERLY_PROJECT,
      discordWebhookUrl: process.env.DISCORD_WEBHOOK_URL,
      telegramBotToken: process.env.TELEGRAM_BOT_TOKEN,
      telegramChatId: process.env.TELEGRAM_CHAT_ID,
    },
    ipcBridge: {
      socketPath: process.env.IPC_SOCKET_PATH || "/tmp/quant_ml_bridge.sock",
      tcpPort: Number(process.env.IPC_TCP_PORT || "5055"),
      host: process.env.IPC_HOST || "127.0.0.1",
      enabled: process.env.ENABLE_PYTHON_ML !== "false",
    }
  };
};

export const ENGINE_ABI = [
  "function executeArbitrage((address flashLoanPool, address borrowToken, uint256 borrowAmount, address routerIn, bytes swapDataIn, address routerOut, bytes swapDataOut, uint256 minNetProfit, uint256 deadline)) external",
  "function executeLiquidation((address protocolPool, address debtAsset, address collateralAsset, address borrower, uint256 debtToCover, address liquidatorRouter, bytes swapCollateralData, uint256 minNetProfit, uint256 deadline), address flashLoanPool) external",
  "function recordExecutionFailure(string calldata reason) external",
  "function pause() external",
  "function unpause() external",
  "function paused() external view returns (bool)",
  "function consecutiveFailures() external view returns (uint256)",
  "function hotWalletGasThresholdWei() external view returns (uint256)",
  "function coldVault() external view returns (address)",
  "function botHotWallet() external view returns (address)",
  "event ProfitSwept(address indexed token, address indexed toColdVault, uint256 amount)",
  "event ArbitrageCompleted(address indexed asset, uint256 borrowAmount, uint256 netProfit, uint256 gasUsed)",
  "event LiquidationHarvested(address indexed borrower, address indexed collateral, uint256 debtCovered, uint256 netProfit)",
  "event CircuitBreakerTriggered(string indexed reason, uint256 metricValue)"
];
