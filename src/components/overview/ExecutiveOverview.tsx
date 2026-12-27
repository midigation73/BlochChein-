import React from "react";
import { 
  ArrowLeftRight, 
  Vault, 
  Layers, 
  Flame, 
  TrendingUp, 
  ShieldCheck, 
  Zap, 
  ArrowUpRight, 
  Activity,
  AlertTriangle,
  Play
} from "lucide-react";
import { 
  SystemOverview, 
  ArbitrageOpportunity, 
  MorphoMarket, 
  LrtAssetInfo, 
  AtRiskLoan 
} from "../../types";
import { ActiveTab } from "../Navigation";

interface ExecutiveOverviewProps {
  systemOverview: SystemOverview | null;
  opportunities: ArbitrageOpportunity[];
  markets: MorphoMarket[];
  lrtAssets: LrtAssetInfo[];
  atRiskLoans: AtRiskLoan[];
  onNavigate: (tab: ActiveTab) => void;
  onExecuteBestArbitrage: () => void;
  onRunKeeperRebalance: () => void;
  onHarvestBestLiquidation: () => void;
}

export const ExecutiveOverview: React.FC<ExecutiveOverviewProps> = ({
  systemOverview,
  opportunities,
  markets,
  lrtAssets,
  atRiskLoans,
  onNavigate,
  onExecuteBestArbitrage,
  onRunKeeperRebalance,
  onHarvestBestLiquidation,
}) => {
  const bestArb = opportunities[0];
  const spikedMarket = markets.find(m => m.utilizationPct >= 90);
  const bestLrt = lrtAssets[0];
  const liquidatableLoan = atRiskLoans.find(l => l.healthFactor < 1.0);

  return (
    <div className="space-y-6">
      {/* Executive Command Banner */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-5 relative overflow-hidden">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-cyan-400 text-xs font-mono font-semibold uppercase tracking-wider mb-1">
              <Activity className="w-4 h-4" /> Global Portfolio Terminal
            </div>
            <h2 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
              Institutional DeFi Yield & Execution Matrix
            </h2>
            <p className="text-xs sm:text-sm text-slate-400 mt-1 max-w-2xl">
              Operating 4 synchronized quantitative modules across Ethereum L1, Arbitrum, Base, Optimism, Solana, and Hyperliquid. Automated keeper bots continuously secure spreads and defend vault solvency.
            </p>
          </div>

          <div className="flex items-center gap-3 flex-wrap">
            <button
              onClick={() => onNavigate("copilot")}
              className="px-4 py-2 rounded-lg bg-purple-600/20 hover:bg-purple-600/30 text-purple-300 border border-purple-500/40 text-xs font-mono font-bold transition-colors flex items-center gap-1.5"
            >
              <span>AI RISK STRESS-TEST</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
            <div className="px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-800 font-mono text-xs">
              <span className="text-slate-400">STATUS:</span>{" "}
              <span className="text-emerald-400 font-semibold">ALL 4 MOTORS ACTIVE</span>
            </div>
          </div>
        </div>
      </div>

      {/* The 4 Strategy Quadrants */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        
        {/* Quadrant 1: Cross-Chain Arbitrage */}
        <div className="bg-slate-900/80 border border-slate-800 hover:border-cyan-500/50 rounded-xl p-4 flex flex-col justify-between transition-all group">
          <div>
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <div className="p-1.5 rounded-md bg-cyan-500/20 text-cyan-400">
                  <ArrowLeftRight className="w-4 h-4" />
                </div>
                <span className="text-xs font-mono uppercase text-slate-400 font-semibold">Strategy 01</span>
              </div>
              <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-cyan-950 text-cyan-300 border border-cyan-800">
                {opportunities.length} Detected
              </span>
            </div>

            <h3 className="text-sm font-bold text-white group-hover:text-cyan-300 transition-colors">
              Cross-Chain / Delta-Neutral
            </h3>
            <p className="text-[11px] text-slate-400 mt-1 line-clamp-2">
              Layer 2 price divergence & Hyperliquid/dYdX perpetual funding rate captures.
            </p>

            <div className="mt-4 p-2.5 bg-slate-950 rounded-lg border border-slate-800/80 font-mono text-xs space-y-1">
              <div className="text-slate-400 text-[10px]">TOP SPREAD:</div>
              <div className="text-white font-bold flex justify-between">
                <span>{bestArb?.asset} ({bestArb?.sourceChain} → {bestArb?.targetChain})</span>
                <span className="text-emerald-400">+{bestArb?.grossSpreadPct}%</span>
              </div>
              <div className="text-[11px] text-emerald-300 font-semibold">
                Net: +${bestArb?.netProfitUsd.toLocaleString()} USD
              </div>
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-slate-800 flex items-center justify-between">
            <button
              onClick={() => onNavigate("arbitrage")}
              className="text-xs font-mono text-cyan-400 hover:text-cyan-300 flex items-center gap-1 font-semibold"
            >
              Configure Router <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={onExecuteBestArbitrage}
              className="px-2.5 py-1 rounded bg-cyan-600 hover:bg-cyan-500 text-slate-950 text-[11px] font-mono font-bold transition-colors"
            >
              Flash Execute
            </button>
          </div>
        </div>

        {/* Quadrant 2: Morpho Curators */}
        <div className="bg-slate-900/80 border border-slate-800 hover:border-purple-500/50 rounded-xl p-4 flex flex-col justify-between transition-all group">
          <div>
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <div className="p-1.5 rounded-md bg-purple-500/20 text-purple-400">
                  <Vault className="w-4 h-4" />
                </div>
                <span className="text-xs font-mono uppercase text-slate-400 font-semibold">Strategy 02</span>
              </div>
              {spikedMarket ? (
                <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-amber-950 text-amber-300 border border-amber-800 font-bold animate-pulse">
                  Util Spike: {spikedMarket.utilizationPct}%
                </span>
              ) : (
                <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-purple-950 text-purple-300 border border-purple-800">
                  Optimal
                </span>
              )}
            </div>

            <h3 className="text-sm font-bold text-white group-hover:text-purple-300 transition-colors">
              Morpho Liquidity Curation
            </h3>
            <p className="text-[11px] text-slate-400 mt-1 line-clamp-2">
              Isolated market risk vaults with real-time algorithmic APY vs liquidation penalty allocation.
            </p>

            <div className="mt-4 p-2.5 bg-slate-950 rounded-lg border border-slate-800/80 font-mono text-xs space-y-1">
              <div className="text-slate-400 text-[10px]">CURATED VAULT APY:</div>
              <div className="text-white font-bold flex justify-between">
                <span>Blended Return</span>
                <span className="text-emerald-400 font-bold">10.42% APY</span>
              </div>
              <div className="text-[11px] text-slate-400">
                Bad Debt: <span className="text-blue-300 font-semibold">$0.00 (Zero loss)</span>
              </div>
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-slate-800 flex items-center justify-between">
            <button
              onClick={() => onNavigate("morpho")}
              className="text-xs font-mono text-purple-400 hover:text-purple-300 flex items-center gap-1 font-semibold"
            >
              Vault Details <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={onRunKeeperRebalance}
              className="px-2.5 py-1 rounded bg-purple-600 hover:bg-purple-500 text-white text-[11px] font-mono font-bold transition-colors"
            >
              Trim Risk
            </button>
          </div>
        </div>

        {/* Quadrant 3: LRT & AVS Stacking */}
        <div className="bg-slate-900/80 border border-slate-800 hover:border-emerald-500/50 rounded-xl p-4 flex flex-col justify-between transition-all group">
          <div>
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <div className="p-1.5 rounded-md bg-emerald-500/20 text-emerald-400">
                  <Layers className="w-4 h-4" />
                </div>
                <span className="text-xs font-mono uppercase text-slate-400 font-semibold">Strategy 03</span>
              </div>
              <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-emerald-950 text-emerald-300 border border-emerald-800">
                11.7% Yield
              </span>
            </div>

            <h3 className="text-sm font-bold text-white group-hover:text-emerald-300 transition-colors">
              LRT & AVS Restaking Stack
            </h3>
            <p className="text-[11px] text-slate-400 mt-1 line-clamp-2">
              Layering base staking + LRT points + EigenLayer/Symbiotic AVS validation cash-flows.
            </p>

            <div className="mt-4 p-2.5 bg-slate-950 rounded-lg border border-slate-800/80 font-mono text-xs space-y-1">
              <div className="text-slate-400 text-[10px]">STACKED BREAKDOWN:</div>
              <div className="text-white font-bold flex justify-between">
                <span>{bestLrt?.symbol} (Ether.fi)</span>
                <span className="text-emerald-400">+{bestLrt?.totalLayeredApy.toFixed(1)}%</span>
              </div>
              <div className="text-[11px] text-slate-400">
                Collateral LTV: <span className="text-slate-200">{bestLrt?.collateralDiscountLtvPct}% in Morpho</span>
              </div>
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-slate-800 flex items-center justify-between">
            <button
              onClick={() => onNavigate("lrt")}
              className="text-xs font-mono text-emerald-400 hover:text-emerald-300 flex items-center gap-1 font-semibold"
            >
              Wrap & Restake <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
            <span className="text-[11px] font-mono text-slate-500">4 AVS Active</span>
          </div>
        </div>

        {/* Quadrant 4: Liquidation Harvester */}
        <div className="bg-slate-900/80 border border-slate-800 hover:border-rose-500/50 rounded-xl p-4 flex flex-col justify-between transition-all group">
          <div>
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <div className="p-1.5 rounded-md bg-rose-500/20 text-rose-400">
                  <Flame className="w-4 h-4" />
                </div>
                <span className="text-xs font-mono uppercase text-slate-400 font-semibold">Strategy 04</span>
              </div>
              {liquidatableLoan ? (
                <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-rose-950 text-rose-300 border border-rose-800 font-bold animate-pulse">
                  HF &lt; 1.0 Ready
                </span>
              ) : (
                <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-slate-800 text-slate-300">
                  Listening
                </span>
              )}
            </div>

            <h3 className="text-sm font-bold text-white group-hover:text-rose-300 transition-colors">
              Flash Liquidation Harvester
            </h3>
            <p className="text-[11px] text-slate-400 mt-1 line-clamp-2">
              Automated mempool listener tracking Chainlink oracle deviations to seize 5-15% bonus spreads.
            </p>

            <div className="mt-4 p-2.5 bg-slate-950 rounded-lg border border-slate-800/80 font-mono text-xs space-y-1">
              <div className="text-slate-400 text-[10px]">AT-RISK LOAN IN QUEUE:</div>
              <div className="text-white font-bold flex justify-between">
                <span>{liquidatableLoan ? `${liquidatableLoan.protocol} (${liquidatableLoan.chain})` : "Scanning..."}</span>
                <span className="text-rose-400">{liquidatableLoan ? `HF ${liquidatableLoan.healthFactor.toFixed(3)}` : "Safe"}</span>
              </div>
              <div className="text-[11px] text-emerald-300 font-semibold">
                Net Bonus: +${liquidatableLoan?.estimatedNetProfitUsd.toLocaleString()} USD
              </div>
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-slate-800 flex items-center justify-between">
            <button
              onClick={() => onNavigate("liquidation")}
              className="text-xs font-mono text-rose-400 hover:text-rose-300 flex items-center gap-1 font-semibold"
            >
              Mempool Radar <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={onHarvestBestLiquidation}
              disabled={!liquidatableLoan}
              className="px-2.5 py-1 rounded bg-rose-600 hover:bg-rose-500 disabled:opacity-50 text-white text-[11px] font-mono font-bold transition-colors"
            >
              Harvest Spread
            </button>
          </div>
        </div>

      </div>

      {/* Global Portfolio Allocation & Real-Time Activity Log */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Capital Distribution Breakdown (6 cols) */}
        <div className="lg:col-span-6 bg-slate-900/80 border border-slate-800 rounded-xl p-5 font-mono">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-semibold text-white font-sans">Capital Allocation by Strategy</h3>
            <span className="text-xs text-slate-400">Total: $68.5M USDC</span>
          </div>

          <div className="space-y-3 text-xs">
            {/* Morpho Curated Vault */}
            <div>
              <div className="flex justify-between text-slate-300 mb-1">
                <span className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-sm bg-purple-500"></span>
                  2. Morpho Curated Risk Vaults
                </span>
                <span className="font-bold text-white">$40.0M (58.4%)</span>
              </div>
              <div className="h-2 w-full bg-slate-950 rounded-full overflow-hidden">
                <div className="h-full bg-purple-500 rounded-full" style={{ width: "58.4%" }}></div>
              </div>
            </div>

            {/* LRT Staked Collateral */}
            <div>
              <div className="flex justify-between text-slate-300 mb-1">
                <span className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-sm bg-emerald-500"></span>
                  3. LRT & AVS Restaking Layer
                </span>
                <span className="font-bold text-white">$18.5M (27.0%)</span>
              </div>
              <div className="h-2 w-full bg-slate-950 rounded-full overflow-hidden">
                <div className="h-full bg-emerald-500 rounded-full" style={{ width: "27.0%" }}></div>
              </div>
            </div>

            {/* Delta-Neutral Arbitrage */}
            <div>
              <div className="flex justify-between text-slate-300 mb-1">
                <span className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-sm bg-cyan-500"></span>
                  1. Delta-Neutral Perp & Cross-Chain
                </span>
                <span className="font-bold text-white">$7.5M (10.9%)</span>
              </div>
              <div className="h-2 w-full bg-slate-950 rounded-full overflow-hidden">
                <div className="h-full bg-cyan-500 rounded-full" style={{ width: "10.9%" }}></div>
              </div>
            </div>

            {/* Flash Liquidation Buffer */}
            <div>
              <div className="flex justify-between text-slate-300 mb-1">
                <span className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-sm bg-rose-500"></span>
                  4. Liquidation Flash Buffer
                </span>
                <span className="font-bold text-white">$2.5M (3.7%)</span>
              </div>
              <div className="h-2 w-full bg-slate-950 rounded-full overflow-hidden">
                <div className="h-full bg-rose-500 rounded-full" style={{ width: "3.7%" }}></div>
              </div>
            </div>
          </div>
        </div>

        {/* Live Multi-Motor Transaction Feed (6 cols) */}
        <div className="lg:col-span-6 bg-slate-900/80 border border-slate-800 rounded-xl p-5 font-mono text-xs">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-semibold text-white font-sans">Live On-Chain Keeper Feed</h3>
            <span className="text-[11px] text-emerald-400 font-semibold flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
              STREAMING
            </span>
          </div>

          <div className="space-y-2.5">
            <div className="p-2.5 bg-slate-950 border border-slate-800 rounded-lg flex items-center justify-between">
              <div>
                <span className="px-1.5 py-0.2 rounded text-[10px] bg-rose-950 text-rose-300 border border-rose-800 font-bold mr-2">
                  LIQUIDATION
                </span>
                <span className="text-slate-200">Aave v3 (Arbitrum) flash-loan liquidated: seized 320 WETH</span>
              </div>
              <span className="text-emerald-400 font-bold">+$22,590</span>
            </div>

            <div className="p-2.5 bg-slate-950 border border-slate-800 rounded-lg flex items-center justify-between">
              <div>
                <span className="px-1.5 py-0.2 rounded text-[10px] bg-cyan-950 text-cyan-300 border border-cyan-800 font-bold mr-2">
                  ARBITRAGE
                </span>
                <span className="text-slate-200">LayerZero OFT routed ETH Arbitrum → Base</span>
              </div>
              <span className="text-emerald-400 font-bold">+$2,220</span>
            </div>

            <div className="p-2.5 bg-slate-950 border border-slate-800 rounded-lg flex items-center justify-between">
              <div>
                <span className="px-1.5 py-0.2 rounded text-[10px] bg-purple-950 text-purple-300 border border-purple-800 font-bold mr-2">
                  REBALANCE
                </span>
                <span className="text-slate-200">Keeper rebalanced $1.8M weETH/USDC → wstETH</span>
              </div>
              <span className="text-slate-400">0 Bad Debt</span>
            </div>

            <div className="p-2.5 bg-slate-950 border border-slate-800 rounded-lg flex items-center justify-between">
              <div>
                <span className="px-1.5 py-0.2 rounded text-[10px] bg-emerald-950 text-emerald-300 border border-emerald-800 font-bold mr-2">
                  AVS RESTAKE
                </span>
                <span className="text-slate-200">Compounded EigenDA & Brevis validation rewards</span>
              </div>
              <span className="text-emerald-400 font-bold">+$1,420</span>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
};
