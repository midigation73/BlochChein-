/**
 * Institutional DeFi Quantitative Strategy Suite Types
 */

// Strategy 1: Cross-Chain / Cross-Layer Arbitrage & Delta-Neutral Hedging
export interface CrossChainAssetPrice {
  asset: string; // "ETH" | "BTC" | "SOL" | "ARB" | "OP"
  chain: string; // "Arbitrum" | "Base" | "Optimism" | "Ethereum" | "Solana"
  spotPrice: number;
  liquidityDepthUsd: number;
  lastUpdatedBlock: number;
}

export interface PerpMarketFunding {
  asset: string;
  venue: "Hyperliquid" | "dYdX v4" | "Aevo" | "GMX v2";
  markPrice: number;
  indexPrice: number;
  fundingRate8h: number; // e.g. 0.00025 (0.025% per 8h)
  annualizedApy: number; // fundingRate8h * 3 * 365 * 100
  openInterestUsd: number;
  predictedFunding8h: number;
}

export interface ArbitrageOpportunity {
  id: string;
  asset: string;
  sourceChain: string;
  targetChain: string;
  sourceSpotPrice: number;
  targetSpotPrice: number;
  grossSpreadPct: number;
  grossSpreadUsd: number;
  bridgeRoute: "LayerZero OFT" | "Wormhole Portal" | "Stargate v2" | "Arbitrum Bridge";
  bridgeFeeUsd: number;
  gasEstimatedUsd: number;
  flashLoanFeeUsd: number; // 0.05% or 0% depending on Balancer/Morpho
  netProfitUsd: number;
  netMarginPct: number;
  capitalRequiredUsd: number;
  flashLoanProvider: "Balancer V2" | "Morpho Blue" | "Aave v3";
  status: "DETECTED" | "ROUTING" | "EXECUTED" | "EXPIRED";
  timestamp: string;
}

export interface DeltaNeutralPosition {
  id: string;
  asset: string;
  spotVenue: string;
  perpVenue: string;
  spotEntryPrice: number;
  perpEntryPrice: number;
  positionSizeUsd: number;
  currentSpotPrice: number;
  currentPerpPrice: number;
  fundingAccumulatedUsd: number;
  deltaExposure: number; // Net delta near 0.0000
  durationHours: number;
  currentAnnualizedYield: number;
  status: "ACTIVE" | "CLOSING" | "CLOSED";
}

// Strategy 2: Algorithmic Liquidity Curation & Peer-to-Peer Risk Vaults (Morpho Curators)
export interface MorphoMarket {
  id: string;
  pairName: string; // e.g. "wstETH / USDC (91.5% LLTV)"
  collateralToken: string;
  loanToken: string;
  lltv: number; // 0.86, 0.915, 0.945
  supplyApy: number;
  borrowApy: number;
  totalSuppliedUsd: number;
  totalBorrowedUsd: number;
  utilizationPct: number;
  supplyCapUsd: number;
  oracle: "Chainlink" | "RedStone" | "Chronicle";
  curatorRiskRating: "AAA" | "AA" | "A" | "BBB";
  liquidationPenaltyPct: number;
  riskAdjustedApy: number; // APY - (liquidation risk factor * utilization)
  allocatedAmountUsd: number;
  targetAllocationPct: number;
  currentAllocationPct: number;
  status: "OPTIMAL" | "HIGH_UTILIZATION_WARNING" | "CAPPED" | "TRIMMING";
}

export interface CuratorVaultState {
  vaultName: string;
  curatorName: string; // e.g. "AlphaBlock Institutional Risk"
  underlyingAsset: string;
  totalAssetsUsd: number;
  blendedNetApy: number;
  totalBorrowExposureUsd: number;
  reserveRatioPct: number;
  badDebtRealizedUsd: number;
  maxAllowableUtilizationPct: number;
  rebalanceThresholdBps: number;
  autoKeeperRebalanceActive: boolean;
  lastRebalanceTimestamp: string;
}

export interface VaultRebalanceLog {
  id: string;
  timestamp: string;
  blockNumber: number;
  action: string;
  fromMarket: string;
  toMarket: string;
  amountUsd: number;
  reason: string;
  txHash: string;
  gasSpentUsd: number;
}

// Strategy 3: Liquid Restaking Token (LRT) & Actively Validated Services (AVS) Strategies
export interface LrtAssetInfo {
  id: string;
  symbol: string; // "eETH" | "pufETH" | "ezETH" | "rsETH"
  name: string;
  protocol: "Ether.fi" | "Puffer Finance" | "Renzo Protocol" | "Kelp DAO";
  baseAsset: "ETH";
  exchangeRate: number; // e.g. 1.054 ETH
  tvlUsd: number;
  baseStakingApy: number; // ~3.2%
  lrtPointsApy: number; // ~4.5% equivalent
  avsFeeApy: number; // ~3.8%
  totalLayeredApy: number; // Sum
  instantWithdrawalLiquidityUsd: number;
  collateralDiscountLtvPct: number; // Can be used in money markets at 85% LTV
  delegatedOperatorCount: number;
}

export interface AvsServiceInfo {
  id: string;
  name: string;
  category: "Data Availability" | "Shared Sequencer" | "ZKP Prover" | "Oracle Network" | "Cross-Chain Coprocessor";
  restakingHub: "EigenLayer" | "Symbiotic" | "Karak";
  activeTvlUsd: number;
  delegatedNodes: number;
  annualFeeYieldPct: number;
  slashingConditions: string[];
  slashingRiskLevel: "LOW" | "MODERATE" | "HIGH";
  dualTokenStakingEnabled: boolean;
  uptime90d: number;
}

export interface RestakingPosition {
  id: string;
  lrtSymbol: string;
  principalEth: number;
  principalUsd: number;
  activeAvsAllocated: string[];
  borrowedCreditLineUsd: number;
  netLayeredApy: number;
  totalYieldEarnedUsd: number;
  autoCompound: boolean;
  createdAt: string;
}

// Strategy 4: Liquidation & Bad Debt Harvesting
export interface AtRiskLoan {
  id: string;
  protocol: "Aave v3" | "Compound v3" | "Morpho Blue" | "Euler v2";
  chain: "Arbitrum" | "Base" | "Ethereum" | "Optimism";
  borrowerAddress: string;
  collateralAsset: string;
  collateralAmount: number;
  collateralValueUsd: number;
  debtAsset: string;
  debtAmount: number;
  debtValueUsd: number;
  liquidationThresholdPct: number;
  healthFactor: number; // < 1.0 is liquidatable
  maxSeizableDebtUsd: number;
  liquidationBonusPct: number; // 5% to 15%
  estimatedGrossProfitUsd: number;
  estimatedFlashLoanFeeUsd: number;
  estimatedSwapSlippageUsd: number;
  estimatedGasUsd: number;
  estimatedNetProfitUsd: number;
  oracleDeviationPct: number;
  oracleSource: string;
  status: "LIQUIDATABLE" | "IMMINENT_RISK" | "SAFE";
}

export interface LiquidationHistoryRecord {
  id: string;
  timestamp: string;
  txHash: string;
  protocol: string;
  chain: string;
  debtCoveredAsset: string;
  debtCoveredAmountUsd: number;
  collateralSeizedAsset: string;
  collateralSeizedValueUsd: number;
  bonusSpreadCapturedUsd: number;
  flashLoanProvider: string;
  netProfitUsd: number;
  status: "SETTLED" | "PENDING";
}

// Suite System State
export interface SystemOverview {
  blockNumber: number;
  blockTimestamp: string;
  totalCapitalManagedUsd: number;
  totalDailyYieldUsd: number;
  blendedNetAnnualizedApy: number;
  activeKeeperBots: number;
  arbitrageVolume24hUsd: number;
  arbitrageProfit24hUsd: number;
  morphoVaultAssetsUsd: number;
  lrtStakedAssetsUsd: number;
  liquidationsHarvested24hUsd: number;
  badDebtAvertedUsd: number;
  networkGasGwei: {
    ethereum: number;
    arbitrum: number;
    base: number;
    optimism: number;
  };
}

export interface StrategyCopilotMessage {
  id: string;
  sender: "user" | "assistant";
  text: string;
  timestamp: string;
  structuredMetrics?: {
    recommendation: string;
    riskScore: number;
    suggestedAction: string;
    projectedYieldImpact: string;
  };
}

// Live Borrowing & Flash-Loan Pools
export interface BorrowingPool {
  id: string;
  protocol: "Aave v3" | "Morpho Blue" | "Balancer v2" | "Compound v3";
  chain: "Arbitrum" | "Base" | "Ethereum" | "Optimism";
  asset: string;
  poolAddress: string;
  borrowApy: number;
  supplyApy: number;
  totalLiquidityUsd: number;
  availableToBorrowUsd: number;
  utilizationPct: number;
  flashLoanAvailable: boolean;
  flashLoanFeeBps: number;
  verifiedContract: boolean;
  status: "CONNECTED" | "SYNCING" | "DEGRADED";
  rpcLatencyMs: number;
}

// Transferable Clubs, Vaults & Pools
export interface FundSourceClub {
  id: string;
  name: string;
  category: "Cold Vault" | "Curator Vault" | "Borrowing Pool" | "LRT / Restaking" | "Strategy Reserve" | "Custom Club";
  protocol: string;
  chain: "Arbitrum" | "Base" | "Ethereum" | "Optimism";
  chainId: number;
  contractAddress: string;
  primaryAsset: string;
  supportedAssets: string[];
  availableBalanceUsd: number;
  apyPct: number;
  withdrawMethod: string;
  status: "CONNECTED" | "LOCKED";
  isCustom?: boolean;
}

export interface WalletTransferRecord {
  id: string;
  timestamp: string;
  sourceClubId: string;
  sourceClubName: string;
  protocol: string;
  chain: string;
  chainId: number;
  asset: string;
  amountUsd: number;
  amountToken: string;
  destinationWallet: string;
  txHash: string;
  encodedCalldata: string;
  targetContract: string;
  executionMethod: "BROWSER_WALLET" | "CONTRACT_RELAY";
  gasCostUsd: number;
  blockNumber: number;
  explorerUrl: string;
  status: "CONFIRMED" | "BROADCASTED";
}

