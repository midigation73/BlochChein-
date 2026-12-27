import React, { useState } from "react";
import { 
  Vault, 
  ShieldCheck, 
  AlertTriangle, 
  RefreshCw, 
  TrendingUp, 
  Layers, 
  Sliders, 
  CheckCircle2, 
  ArrowRight,
  Info,
  Clock,
  Sparkles
} from "lucide-react";
import { 
  MorphoMarket, 
  CuratorVaultState, 
  VaultRebalanceLog 
} from "../../types";

interface MorphoCuratorModuleProps {
  markets: MorphoMarket[];
  vaultState: CuratorVaultState;
  rebalanceLogs: VaultRebalanceLog[];
  onTriggerRebalance: (fromId?: string, toId?: string, amount?: number) => Promise<any>;
}

export const MorphoCuratorModule: React.FC<MorphoCuratorModuleProps> = ({
  markets,
  vaultState,
  rebalanceLogs,
  onTriggerRebalance,
}) => {
  const [isRebalancing, setIsRebalancing] = useState<boolean>(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Rebalance form customization
  const [fromMarketId, setFromMarketId] = useState<string>(
    markets.find(m => m.utilizationPct > 90)?.id || markets[3]?.id || markets[0]?.id
  );
  const [toMarketId, setToMarketId] = useState<string>(markets[0]?.id);
  const [rebalanceAmount, setRebalanceAmount] = useState<number>(1500000);

  const spikedMarket = markets.find(m => m.utilizationPct > 90);

  const handleRunRebalance = async () => {
    setIsRebalancing(true);
    setSuccessMessage(null);
    try {
      const res = await onTriggerRebalance(fromMarketId, toMarketId, rebalanceAmount);
      if (res && res.message) {
        setSuccessMessage(res.message);
      }
    } catch (err) {
      console.error("Rebalance error:", err);
    } finally {
      setIsRebalancing(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Strategy Concept Banner */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-4 sm:p-5 relative overflow-hidden">
        <div className="absolute -right-8 -top-8 w-44 h-44 bg-purple-500/5 rounded-full blur-2xl pointer-events-none" />
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-purple-400 text-xs font-mono font-semibold uppercase tracking-wider mb-1">
              <Vault className="w-4 h-4" /> Strategy Architecture 02
            </div>
            <h2 className="text-lg sm:text-xl font-bold text-white tracking-tight">
              Algorithmic Liquidity Curation & Peer-to-Peer Risk Vaults
            </h2>
            <p className="text-xs sm:text-sm text-slate-400 mt-1 max-w-3xl">
              Modern isolated lending curation (Morpho Blue / Euler). Dynamically allocating capital into highest risk-adjusted yield markets while continuously monitoring utilization ratios and programmatically rebalancing capital before bad debt can manifest.
            </p>
          </div>
          <div className="flex items-center gap-2 font-mono text-xs">
            <div className="px-3 py-2 rounded-lg bg-slate-950 border border-slate-800">
              <span className="text-slate-500">Vault:</span>{" "}
              <span className="text-purple-300 font-semibold">{vaultState.vaultName}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Vault KPI Summary */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 font-mono">
        <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-4">
          <div className="text-slate-400 text-xs flex items-center gap-1 mb-1">
            <Layers className="w-3.5 h-3.5 text-cyan-400" /> Total Curated Assets
          </div>
          <div className="text-xl sm:text-2xl font-bold text-white">
            ${(vaultState.totalAssetsUsd / 1000000).toFixed(1)}M USDC
          </div>
          <div className="text-[11px] text-slate-500 mt-1">Across 4 isolated markets</div>
        </div>

        <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-4">
          <div className="text-slate-400 text-xs flex items-center gap-1 mb-1">
            <TrendingUp className="w-3.5 h-3.5 text-emerald-400" /> Blended Net APY
          </div>
          <div className="text-xl sm:text-2xl font-bold text-emerald-400">
            {vaultState.blendedNetApy.toFixed(2)}%
          </div>
          <div className="text-[11px] text-slate-500 mt-1">Compounded block-by-block</div>
        </div>

        <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-4">
          <div className="text-slate-400 text-xs flex items-center gap-1 mb-1">
            <ShieldCheck className="w-3.5 h-3.5 text-blue-400" /> Bad Debt Incurred
          </div>
          <div className="text-xl sm:text-2xl font-bold text-blue-300">
            $0.00 (0.00%)
          </div>
          <div className="text-[11px] text-emerald-400 mt-1">100% solvency maintained</div>
        </div>

        <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-4">
          <div className="text-slate-400 text-xs flex items-center gap-1 mb-1">
            <AlertTriangle className="w-3.5 h-3.5 text-amber-400" /> Max Utilization Ceiling
          </div>
          <div className="text-xl sm:text-2xl font-bold text-amber-300">
            {vaultState.maxAllowableUtilizationPct}%
          </div>
          <div className="text-[11px] text-slate-500 mt-1">Auto-trim threshold</div>
        </div>
      </div>

      {/* Utilization Warning Alert if any market spikes */}
      {spikedMarket && (
        <div className="p-4 bg-amber-950/30 border border-amber-500/40 rounded-xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div className="flex items-start sm:items-center gap-3">
            <div className="p-2 rounded-lg bg-amber-500/20 text-amber-400 shrink-0">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div>
              <div className="text-sm font-bold text-amber-200">
                Lending Market Utilization Alert: {spikedMarket.pairName} at {spikedMarket.utilizationPct}%
              </div>
              <div className="text-xs text-amber-300/80 mt-0.5 font-mono">
                Utilization exceeded the 90.0% ceiling. Borrower liquidity is tight; liquidation buffer is degrading. Keeper subroutine recommendation: Trim $1.5M exposure into wstETH/USDC.
              </div>
            </div>
          </div>
          <button
            onClick={handleRunRebalance}
            disabled={isRebalancing}
            className="px-3.5 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-mono font-bold shrink-0 transition-colors shadow-sm"
          >
            {isRebalancing ? "REBALANCING..." : "TRIM RISK VIA KEEPER"}
          </button>
        </div>
      )}

      {/* Main Grid: Isolated Markets List & Yield Allocation Subroutine */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Isolated Lending Markets (7 cols) */}
        <div className="lg:col-span-7 space-y-4">
          <div className="bg-slate-900/80 border border-slate-800 rounded-xl overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Vault className="w-4 h-4 text-purple-400" />
                <h3 className="text-sm font-semibold text-white">Curated Isolated Markets (Morpho Blue)</h3>
              </div>
              <span className="text-[11px] font-mono text-slate-400">LLTV & Risk Audited</span>
            </div>

            <div className="divide-y divide-slate-800/70">
              {markets.map((mkt) => {
                const isWarning = mkt.utilizationPct >= 90;
                return (
                  <div key={mkt.id} className="p-4 hover:bg-slate-800/30 transition-colors">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-2 font-mono">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-white text-sm">{mkt.pairName}</span>
                          <span className={`px-1.5 py-0.2 rounded text-[10px] font-bold border ${
                            mkt.curatorRiskRating === "AAA"
                              ? "bg-emerald-950 text-emerald-300 border-emerald-800/60"
                              : mkt.curatorRiskRating === "AA"
                              ? "bg-blue-950 text-blue-300 border-blue-800/60"
                              : "bg-amber-950 text-amber-300 border-amber-800/60"
                          }`}>
                            RATING {mkt.curatorRiskRating}
                          </span>
                          <span className="px-1.5 py-0.2 rounded text-[10px] bg-slate-800 text-slate-400">
                            LLTV {(mkt.lltv * 100).toFixed(1)}%
                          </span>
                        </div>
                        <div className="text-xs text-slate-400 mt-0.5">
                          Oracle: <span className="text-slate-200">{mkt.oracle}</span> • Supply Cap: ${(mkt.supplyCapUsd / 1000000).toFixed(1)}M
                        </div>
                      </div>

                      <div className="text-right">
                        <div className="text-emerald-400 font-bold text-sm">
                          {mkt.supplyApy.toFixed(2)}% APY
                        </div>
                        <div className="text-[11px] text-slate-400">
                          Risk-Adjusted: <span className="text-cyan-300 font-semibold">{mkt.riskAdjustedApy.toFixed(2)}%</span>
                        </div>
                      </div>
                    </div>

                    {/* Utilization Progress Bar */}
                    <div className="mt-3 space-y-1 font-mono text-xs">
                      <div className="flex justify-between text-[11px]">
                        <span className="text-slate-400">Market Utilization:</span>
                        <span className={isWarning ? "text-amber-400 font-bold" : "text-slate-300 font-medium"}>
                          {mkt.utilizationPct.toFixed(1)}% {isWarning && "(SPIKE ALERT)"}
                        </span>
                      </div>
                      <div className="h-2 w-full bg-slate-950 rounded-full overflow-hidden border border-slate-800">
                        <div 
                          className={`h-full rounded-full transition-all ${
                            isWarning ? "bg-amber-500" : mkt.utilizationPct > 80 ? "bg-cyan-500" : "bg-emerald-500"
                          }`}
                          style={{ width: `${Math.min(mkt.utilizationPct, 100)}%` }}
                        />
                      </div>
                    </div>

                    {/* Vault Allocation Bar */}
                    <div className="mt-2.5 flex items-center justify-between text-[11px] font-mono text-slate-400 pt-2 border-t border-slate-800/40">
                      <div>
                        Vault Capital: <span className="text-white font-semibold">${(mkt.allocatedAmountUsd / 1000000).toFixed(1)}M USDC</span> ({mkt.currentAllocationPct}%)
                      </div>
                      <div>
                        Target Weight: <span className="text-slate-300">{mkt.targetAllocationPct}%</span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right Col: Yield Allocation Subroutine & Keeper Engine (5 cols) */}
        <div className="lg:col-span-5 space-y-6">
          
          {/* Subroutine Formula & Rebalancer */}
          <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-4 sm:p-5 font-mono text-xs">
            <div className="flex items-center justify-between mb-3 font-sans">
              <div className="flex items-center gap-2">
                <Sliders className="w-4 h-4 text-cyan-400" />
                <h3 className="text-sm font-semibold text-white">Yield Allocation Subroutine</h3>
              </div>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-purple-950 text-purple-300 border border-purple-800">
                Keeper Routine
              </span>
            </div>

            <div className="p-3 rounded-lg bg-slate-950 border border-slate-800 space-y-2 mb-4">
              <div className="text-[11px] text-cyan-300 font-semibold uppercase">
                Curator Objective Function:
              </div>
              <div className="text-slate-300 text-xs font-mono bg-slate-900 p-2 rounded border border-slate-800">
                Max Score = APY - (λ_liq × LTV) - (θ × [Util - Ceiling]⁺)
              </div>
              <p className="text-[11px] text-slate-400 leading-relaxed">
                Queries lending market APIs every block. If pool utilization spikes past 90%, the risk penalty sharply discounts the yield score, automatically invoking a keeper rebalance to shift funds into audited AAA collateral.
              </p>
            </div>

            {/* Manual / Keeper Rebalance Dispatch */}
            <div className="space-y-3">
              <div className="text-white font-semibold font-sans text-xs">
                Manual / Automated Keeper Rebalance:
              </div>

              <div>
                <label className="text-slate-400 text-[11px] block mb-1">Source Market (Trim Capital):</label>
                <select
                  value={fromMarketId}
                  onChange={(e) => setFromMarketId(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded px-2.5 py-1.5 text-slate-200"
                >
                  {markets.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.pairName} (Util: {m.utilizationPct}%)
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-slate-400 text-[11px] block mb-1">Destination Market (Deploy Capital):</label>
                <select
                  value={toMarketId}
                  onChange={(e) => setToMarketId(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded px-2.5 py-1.5 text-slate-200"
                >
                  {markets.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.pairName} ({m.curatorRiskRating} - {m.supplyApy}% APY)
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-slate-400 text-[11px] block mb-1">Rebalance Capital (USDC):</label>
                <div className="grid grid-cols-3 gap-2">
                  {[500000, 1000000, 1500000].map((amt) => (
                    <button
                      key={amt}
                      type="button"
                      onClick={() => setRebalanceAmount(amt)}
                      className={`py-1 rounded text-center font-semibold transition-colors ${
                        rebalanceAmount === amt
                          ? "bg-purple-600 text-white"
                          : "bg-slate-950 border border-slate-800 text-slate-400 hover:bg-slate-800"
                      }`}
                    >
                      ${(amt / 1000000).toFixed(1)}M
                    </button>
                  ))}
                </div>
              </div>

              <button
                onClick={handleRunRebalance}
                disabled={isRebalancing}
                className={`w-full py-2.5 rounded-lg font-bold text-xs uppercase tracking-wider transition-all flex items-center justify-center gap-2 ${
                  isRebalancing
                    ? "bg-slate-800 text-slate-500 cursor-not-allowed"
                    : "bg-purple-600 hover:bg-purple-500 text-white shadow-lg shadow-purple-600/20 active:scale-[0.99]"
                }`}
              >
                {isRebalancing ? (
                  <>
                    <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
                    EXECUTING KEEPER REBALANCE...
                  </>
                ) : (
                  <>
                    <RefreshCw className="w-4 h-4" />
                    DISPATCH YIELD ALLOCATION REBALANCE
                  </>
                )}
              </button>

              {successMessage && (
                <div className="p-3 bg-emerald-950/40 border border-emerald-500/40 rounded-lg text-emerald-300 text-[11px]">
                  <CheckCircle2 className="w-4 h-4 inline mr-1 text-emerald-400" />
                  {successMessage}
                </div>
              )}
            </div>
          </div>

          {/* Historical Rebalance Logs */}
          <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-4 font-mono text-xs">
            <div className="flex items-center justify-between mb-3 font-sans">
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-slate-400" />
                <h3 className="text-sm font-semibold text-white">Keeper Rebalance Event Stream</h3>
              </div>
              <span className="text-[10px] text-slate-500">Mined On-Chain</span>
            </div>

            <div className="space-y-2.5">
              {rebalanceLogs.map((log) => (
                <div key={log.id} className="p-2.5 bg-slate-950 border border-slate-800/80 rounded-lg space-y-1">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-purple-300 font-bold flex items-center gap-1">
                      {log.action}
                    </span>
                    <span className="text-slate-500">Block #{log.blockNumber}</span>
                  </div>
                  <div className="text-slate-200 text-xs">
                    Reallocated <span className="font-bold text-white">${(log.amountUsd / 1000000).toFixed(2)}M</span> from {log.fromMarket} → {log.toMarket}
                  </div>
                  <div className="text-[10px] text-slate-400 italic">
                    "{log.reason}"
                  </div>
                  <div className="flex justify-between text-[10px] text-slate-500 pt-1 border-t border-slate-800/60">
                    <span className="truncate max-w-[180px]">Tx: {log.txHash}</span>
                    <span>Gas: ${log.gasSpentUsd.toFixed(2)}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

        </div>

      </div>
    </div>
  );
};
