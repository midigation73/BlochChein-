import React, { useState } from "react";
import { 
  Layers, 
  Sparkles, 
  ShieldCheck, 
  TrendingUp, 
  Zap, 
  Repeat, 
  CheckCircle2, 
  ExternalLink,
  ChevronRight,
  Info,
  DollarSign
} from "lucide-react";
import { 
  LrtAssetInfo, 
  AvsServiceInfo, 
  RestakingPosition 
} from "../../types";

interface LrtRestakingModuleProps {
  lrtAssets: LrtAssetInfo[];
  avsServices: AvsServiceInfo[];
  positions: RestakingPosition[];
  onWrapAndStake: (lrtSymbol: string, amountEth: number, avsIds: string[], autoCompound: boolean) => Promise<any>;
}

export const LrtRestakingModule: React.FC<LrtRestakingModuleProps> = ({
  lrtAssets,
  avsServices,
  positions,
  onWrapAndStake,
}) => {
  const [selectedLrtSymbol, setSelectedLrtSymbol] = useState<string>("eETH");
  const [depositEthAmount, setDepositEthAmount] = useState<number>(100);
  const [selectedAvsIds, setSelectedAvsIds] = useState<string[]>(["avs-eigenda", "avs-espresso", "avs-brevis"]);
  const [autoCompound, setAutoCompound] = useState<boolean>(true);
  const [enableCreditLine, setEnableCreditLine] = useState<boolean>(true);
  const [isWrapping, setIsWrapping] = useState<boolean>(false);
  const [lastWrappedReceipt, setLastWrappedReceipt] = useState<any>(null);

  const selectedLrt = lrtAssets.find(l => l.symbol === selectedLrtSymbol) || lrtAssets[0];

  const toggleAvs = (id: string) => {
    if (selectedAvsIds.includes(id)) {
      if (selectedAvsIds.length > 1) {
        setSelectedAvsIds(selectedAvsIds.filter(x => x !== id));
      }
    } else {
      setSelectedAvsIds([...selectedAvsIds, id]);
    }
  };

  const handleExecuteWrap = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsWrapping(true);
    setLastWrappedReceipt(null);
    try {
      const res = await onWrapAndStake(selectedLrtSymbol, depositEthAmount, selectedAvsIds, autoCompound);
      if (res && res.position) {
        setLastWrappedReceipt(res.position);
      }
    } catch (err) {
      console.error("Wrap error:", err);
    } finally {
      setIsWrapping(false);
    }
  };

  // Calculate leveraged projected yield
  const baseYield = selectedLrt.totalLayeredApy;
  const projectedLeveragedApy = enableCreditLine 
    ? Number((baseYield * 1.35).toFixed(2)) 
    : baseYield;

  return (
    <div className="space-y-6">
      {/* Strategy Concept Banner */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-4 sm:p-5 relative overflow-hidden">
        <div className="absolute -right-8 -top-8 w-44 h-44 bg-emerald-500/5 rounded-full blur-2xl pointer-events-none" />
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-emerald-400 text-xs font-mono font-semibold uppercase tracking-wider mb-1">
              <Layers className="w-4 h-4" /> Strategy Architecture 03
            </div>
            <h2 className="text-lg sm:text-xl font-bold text-white tracking-tight">
              Liquid Restaking Token (LRT) & Actively Validated Services (AVS) Strategies
            </h2>
            <p className="text-xs sm:text-sm text-slate-400 mt-1 max-w-3xl">
              Stacking multiple non-dilutive yield layers on idle ETH/SOL (Base Staking + LRT Points + AVS Validation Fees) via EigenLayer and Symbiotic. Restaked tokens remain collateralized in money markets for flash loans and credit facilities.
            </p>
          </div>
          <div className="flex items-center gap-2 font-mono text-xs">
            <div className="px-3 py-2 rounded-lg bg-slate-950 border border-slate-800">
              <span className="text-slate-500">Total Layered APY:</span>{" "}
              <span className="text-emerald-300 font-semibold">{selectedLrt.totalLayeredApy.toFixed(2)}% APY</span>
            </div>
          </div>
        </div>
      </div>

      {/* Visual Layered Yield Stack Waterfall */}
      <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-5 font-mono">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-sm font-semibold text-white font-sans">Three-Tier Layered Yield Waterfall</h3>
            <p className="text-xs text-slate-400 mt-0.5">Capturing multiple cash-flow vectors simultaneously without selling underlying principal.</p>
          </div>
          <span className="px-2.5 py-1 rounded bg-emerald-950 text-emerald-300 border border-emerald-800 text-xs font-bold">
            BLENDED STACK: {selectedLrt.totalLayeredApy.toFixed(2)}%
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-3 text-xs">
          {/* Layer 1 */}
          <div className="p-3.5 bg-slate-950 border border-slate-800 rounded-lg space-y-1.5 relative overflow-hidden">
            <div className="text-[10px] uppercase font-bold text-blue-400 flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-blue-400"></span> Layer 1: Base Staking
            </div>
            <div className="text-xl font-bold text-white">
              +{selectedLrt.baseStakingApy.toFixed(2)}% <span className="text-xs text-slate-400 font-normal">APY</span>
            </div>
            <p className="text-[11px] text-slate-400">
              Native Beacon chain consensus rewards + MEV priority gas tips.
            </p>
          </div>

          {/* Layer 2 */}
          <div className="p-3.5 bg-slate-950 border border-slate-800 rounded-lg space-y-1.5 relative overflow-hidden">
            <div className="text-[10px] uppercase font-bold text-purple-400 flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-purple-400"></span> Layer 2: LRT Protocol
            </div>
            <div className="text-xl font-bold text-purple-300">
              +{selectedLrt.lrtPointsApy.toFixed(2)}% <span className="text-xs text-slate-400 font-normal">APY</span>
            </div>
            <p className="text-[11px] text-slate-400">
              Protocol rewards, loyalty multiplier points, and liquidity incentives.
            </p>
          </div>

          {/* Layer 3 */}
          <div className="p-3.5 bg-slate-950 border border-slate-800 rounded-lg space-y-1.5 relative overflow-hidden">
            <div className="text-[10px] uppercase font-bold text-emerald-400 flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-emerald-400"></span> Layer 3: AVS Validation
            </div>
            <div className="text-xl font-bold text-emerald-400">
              +{selectedLrt.avsFeeApy.toFixed(2)}% <span className="text-xs text-slate-400 font-normal">APY</span>
            </div>
            <p className="text-[11px] text-slate-400">
              EigenLayer/Symbiotic AVS execution fees (EigenDA, Brevis, Espresso).
            </p>
          </div>

          {/* Combined Total */}
          <div className="p-3.5 bg-gradient-to-br from-emerald-950/60 to-cyan-950/60 border border-emerald-500/40 rounded-lg space-y-1.5 flex flex-col justify-between">
            <div>
              <div className="text-[10px] uppercase font-bold text-emerald-300">
                Total Layered Yield
              </div>
              <div className="text-2xl font-bold text-emerald-300 mt-1">
                {selectedLrt.totalLayeredApy.toFixed(2)}%
              </div>
            </div>
            <div className="text-[11px] text-slate-300 pt-1 border-t border-emerald-800/40">
              Zero principal liquidation risk
            </div>
          </div>
        </div>
      </div>

      {/* 2 Column Layout: Asset Wrapping Module & AVS Services Registry */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Left: Asset Wrapping & Staking Module (5 cols) */}
        <div className="lg:col-span-5 space-y-6">
          <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-4 sm:p-5 font-mono text-xs">
            <div className="flex items-center justify-between mb-4 font-sans">
              <div className="flex items-center gap-2">
                <Repeat className="w-4 h-4 text-emerald-400" />
                <h3 className="text-sm font-semibold text-white">Asset Wrapping & Staking Module</h3>
              </div>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-950 text-emerald-300 border border-emerald-800">
                Collateral Ready
              </span>
            </div>

            <form onSubmit={handleExecuteWrap} className="space-y-4">
              {/* LRT Token Selection */}
              <div>
                <label className="text-slate-300 text-[11px] block mb-1.5 font-sans font-medium">
                  Select Liquid Restaking Token (LRT):
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {lrtAssets.map((l) => (
                    <button
                      key={l.symbol}
                      type="button"
                      onClick={() => setSelectedLrtSymbol(l.symbol)}
                      className={`p-2.5 rounded-lg border text-left transition-all ${
                        selectedLrtSymbol === l.symbol
                          ? "bg-slate-800 border-emerald-500 shadow-sm"
                          : "bg-slate-950 border-slate-800 hover:border-slate-700"
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-white text-xs">{l.symbol}</span>
                        <span className="text-emerald-400 font-bold text-[11px]">{l.totalLayeredApy.toFixed(1)}%</span>
                      </div>
                      <div className="text-[10px] text-slate-400 mt-1">{l.protocol}</div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Deposit Capital */}
              <div>
                <div className="flex justify-between text-slate-300 mb-1">
                  <span>Stake Idle ETH:</span>
                  <span className="text-slate-400">≈ ${(depositEthAmount * 3418.50).toLocaleString()} USD</span>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    value={depositEthAmount}
                    onChange={(e) => setDepositEthAmount(Math.max(1, Number(e.target.value)))}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white text-sm font-bold focus:outline-none focus:border-emerald-500"
                  />
                  <span className="text-slate-400 font-bold px-2">ETH</span>
                </div>
                <div className="grid grid-cols-4 gap-1.5 mt-2">
                  {[25, 50, 100, 250].map((amt) => (
                    <button
                      key={amt}
                      type="button"
                      onClick={() => setDepositEthAmount(amt)}
                      className={`py-1 rounded text-[11px] font-semibold transition-colors ${
                        depositEthAmount === amt
                          ? "bg-emerald-600 text-white"
                          : "bg-slate-950 border border-slate-800 text-slate-400 hover:bg-slate-800"
                      }`}
                    >
                      {amt} ETH
                    </button>
                  ))}
                </div>
              </div>

              {/* Collateral Credit Line Looping Option */}
              <div className="p-3 bg-slate-950 border border-slate-800 rounded-lg space-y-2">
                <div className="flex items-center justify-between">
                  <label className="flex items-center gap-2 text-slate-200 cursor-pointer text-xs">
                    <input
                      type="checkbox"
                      checked={enableCreditLine}
                      onChange={(e) => setEnableCreditLine(e.target.checked)}
                      className="rounded border-slate-700 bg-slate-900 text-emerald-500 focus:ring-0"
                    />
                    <span>Leverage LRT Collateral Credit Line (Morpho)</span>
                  </label>
                  <span className="text-[10px] text-emerald-400 font-bold">+35% Boost</span>
                </div>
                <p className="text-[10px] text-slate-400 leading-relaxed">
                  Automatically deposits wrapped {selectedLrt.symbol} into Morpho Blue as isolated collateral (86% LLTV) to draw down a conservative 40% USDC credit line to loop additional yield.
                </p>
                <div className="pt-1 flex justify-between text-[11px] font-bold">
                  <span className="text-slate-300">Net Boosted APY:</span>
                  <span className="text-emerald-400">{projectedLeveragedApy}% APY</span>
                </div>
              </div>

              {/* Auto-Compound toggle */}
              <div className="flex items-center justify-between p-2.5 bg-slate-950 border border-slate-800 rounded-lg">
                <label className="flex items-center gap-2 text-slate-300 cursor-pointer text-xs">
                  <input
                    type="checkbox"
                    checked={autoCompound}
                    onChange={(e) => setAutoCompound(e.target.checked)}
                    className="rounded border-slate-700 bg-slate-900 text-emerald-500 focus:ring-0"
                  />
                  <span>Automated Keeper Yield Compounding</span>
                </label>
                <span className="text-[10px] text-slate-500">Every 7,200 blocks</span>
              </div>

              {/* Action Button */}
              <button
                type="submit"
                disabled={isWrapping}
                className={`w-full py-2.5 rounded-lg font-bold text-xs uppercase tracking-wider transition-all flex items-center justify-center gap-2 ${
                  isWrapping
                    ? "bg-slate-800 text-slate-500 cursor-not-allowed"
                    : "bg-emerald-500 hover:bg-emerald-400 text-slate-950 shadow-lg shadow-emerald-500/20 active:scale-[0.99]"
                }`}
              >
                {isWrapping ? (
                  <>
                    <span className="w-4 h-4 border-2 border-slate-950 border-t-transparent rounded-full animate-spin"></span>
                    WRAPPING & DELEGATING ASSETS...
                  </>
                ) : (
                  <>
                    <Zap className="w-4 h-4 fill-current" />
                    WRAP {depositEthAmount} ETH INTO {selectedLrt.symbol} & STAKE
                  </>
                )}
              </button>

              {lastWrappedReceipt && (
                <div className="p-3 bg-emerald-950/40 border border-emerald-500/40 rounded-lg text-emerald-300 text-[11px] space-y-1">
                  <div className="font-bold flex items-center gap-1 text-emerald-400">
                    <CheckCircle2 className="w-4 h-4" /> ASSETS SUCCESSFULLY WRAPPED & ALLOCATED
                  </div>
                  <div>Principal: {lastWrappedReceipt.principalEth} ETH (${lastWrappedReceipt.principalUsd.toLocaleString()})</div>
                  <div>Projected Net Yield: {lastWrappedReceipt.netLayeredApy}% APY</div>
                </div>
              )}
            </form>
          </div>
        </div>

        {/* Right: AVS Services Registry & Active Delegations (7 cols) */}
        <div className="lg:col-span-7 space-y-6">
          
          {/* AVS Registry Card */}
          <div className="bg-slate-900/80 border border-slate-800 rounded-xl overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-400" />
                <h3 className="text-sm font-semibold text-white">Actively Validated Services (AVS) Registry</h3>
              </div>
              <span className="text-[11px] font-mono text-slate-400">Slashing & Uptime Audited</span>
            </div>

            <div className="divide-y divide-slate-800/70">
              {avsServices.map((avs) => {
                const isSelected = selectedAvsIds.includes(avs.id);
                return (
                  <div
                    key={avs.id}
                    onClick={() => toggleAvs(avs.id)}
                    className={`p-4 cursor-pointer transition-colors ${
                      isSelected ? "bg-slate-800/40" : "hover:bg-slate-800/20"
                    }`}
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-2 font-mono">
                      <div className="flex items-center gap-2.5">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => {}}
                          className="rounded border-slate-700 bg-slate-900 text-emerald-500 focus:ring-0"
                        />
                        <div>
                          <div className="font-bold text-white text-sm flex items-center gap-2">
                            {avs.name}
                            <span className="text-[10px] px-1.5 py-0.2 rounded bg-purple-950 text-purple-300 border border-purple-800">
                              {avs.restakingHub}
                            </span>
                          </div>
                          <div className="text-xs text-slate-400 mt-0.5">
                            Category: {avs.category} • Nodes: {avs.delegatedNodes}
                          </div>
                        </div>
                      </div>

                      <div className="text-right">
                        <div className="text-emerald-400 font-bold text-sm">
                          +{avs.annualFeeYieldPct.toFixed(2)}% AVS Fee
                        </div>
                        <div className="text-[11px] text-slate-400">
                          90d Uptime: <span className="text-slate-200">{avs.uptime90d}%</span>
                        </div>
                      </div>
                    </div>

                    {/* Slashing condition summary */}
                    <div className="mt-2 text-[11px] font-mono text-slate-400 bg-slate-950 p-2 rounded border border-slate-800/60 flex items-center justify-between">
                      <span className="truncate max-w-[320px]">
                        Slashing Vector: <span className="text-slate-300">{avs.slashingConditions.join("; ")}</span>
                      </span>
                      <span className={`px-1.5 py-0.2 rounded text-[10px] font-bold ${
                        avs.slashingRiskLevel === "LOW" ? "text-emerald-400" : "text-amber-400"
                      }`}>
                        {avs.slashingRiskLevel} RISK
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Active Restaking Positions */}
          <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-4 font-mono text-xs">
            <div className="flex items-center justify-between mb-3 font-sans">
              <div className="flex items-center gap-2">
                <Layers className="w-4 h-4 text-cyan-400" />
                <h3 className="text-sm font-semibold text-white">Active Restaked Positions & Yield Harvest</h3>
              </div>
              <span className="text-[11px] text-emerald-400 font-semibold font-mono">Real-Time Accrual</span>
            </div>

            <div className="space-y-3">
              {positions.map((pos) => (
                <div key={pos.id} className="p-3.5 bg-slate-950 border border-slate-800 rounded-lg space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-white font-bold text-sm flex items-center gap-2">
                      {pos.principalEth} {pos.lrtSymbol} Restaked
                      <span className="px-1.5 py-0.2 text-[10px] rounded bg-emerald-950 text-emerald-300 border border-emerald-800">
                        {pos.netLayeredApy.toFixed(2)}% APY
                      </span>
                    </span>
                    <span className="text-emerald-400 font-bold">
                      +${pos.totalYieldEarnedUsd.toLocaleString()} Earned
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-[11px] text-slate-400 pt-1 border-t border-slate-800/60">
                    <div>
                      Principal Value: <span className="text-slate-200 font-semibold">${pos.principalUsd.toLocaleString()}</span>
                    </div>
                    <div>
                      Credit Line Drawn: <span className="text-cyan-300 font-semibold">${pos.borrowedCreditLineUsd.toLocaleString()}</span>
                    </div>
                    <div>
                      Delegated Services: <span className="text-slate-300">{pos.activeAvsAllocated.length} AVS</span>
                    </div>
                    <div>
                      Auto-Compound: <span className="text-emerald-400 font-semibold">{pos.autoCompound ? "ENABLED" : "MANUAL"}</span>
                    </div>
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
