import React, { useState } from "react";
import { 
  Flame, 
  AlertCircle, 
  TrendingUp, 
  ShieldAlert, 
  Zap, 
  CheckCircle2, 
  Clock, 
  ExternalLink,
  DollarSign,
  Radio,
  Sparkles
} from "lucide-react";
import { AtRiskLoan, LiquidationHistoryRecord } from "../../types";

interface LiquidationModuleProps {
  atRiskLoans: AtRiskLoan[];
  history: LiquidationHistoryRecord[];
  onHarvestLiquidation: (loanId: string, gasPriorityGwei: number) => Promise<any>;
}

export const LiquidationModule: React.FC<LiquidationModuleProps> = ({
  atRiskLoans,
  history,
  onHarvestLiquidation,
}) => {
  const [selectedLoanId, setSelectedLoanId] = useState<string>(atRiskLoans[0]?.id || "");
  const [gasPriorityGwei, setGasPriorityGwei] = useState<number>(25);
  const [isHarvesting, setIsHarvesting] = useState<boolean>(false);
  const [lastHarvestReceipt, setLastHarvestReceipt] = useState<any>(null);
  const [autoMempoolBotActive, setAutoMempoolBotActive] = useState<boolean>(true);

  const selectedLoan = atRiskLoans.find(l => l.id === selectedLoanId) || atRiskLoans[0];

  const handleHarvest = async (loanId?: string) => {
    const id = loanId || selectedLoanId;
    if (!id) return;
    setIsHarvesting(true);
    setLastHarvestReceipt(null);
    try {
      const res = await onHarvestLiquidation(id, gasPriorityGwei);
      if (res && res.execution) {
        setLastHarvestReceipt(res.execution);
      }
    } catch (err) {
      console.error("Harvest error:", err);
    } finally {
      setIsHarvesting(false);
    }
  };

  const totalLiquidatableProfit = atRiskLoans
    .filter(l => l.healthFactor < 1.0)
    .reduce((acc, l) => acc + l.estimatedNetProfitUsd, 0);

  return (
    <div className="space-y-6">
      {/* Strategy Concept Banner */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-4 sm:p-5 relative overflow-hidden">
        <div className="absolute -right-8 -top-8 w-44 h-44 bg-rose-500/5 rounded-full blur-2xl pointer-events-none" />
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-rose-400 text-xs font-mono font-semibold uppercase tracking-wider mb-1">
              <Flame className="w-4 h-4" /> Strategy Architecture 04
            </div>
            <h2 className="text-lg sm:text-xl font-bold text-white tracking-tight">
              Liquidation & Bad Debt Harvesting Engine
            </h2>
            <p className="text-xs sm:text-sm text-slate-400 mt-1 max-w-3xl">
              Real-time mempool-listening node combined with Chainlink oracle deviation monitoring. The instant a borrower's Health Factor drops below 1.00, our bot dispatches a flash-loan liquidation transaction to seize discounted collateral (5%–15% bonus spread) in one atomic transaction.
            </p>
          </div>
          <div className="flex items-center gap-2 font-mono text-xs">
            <div className="px-3 py-2 rounded-lg bg-slate-950 border border-slate-800">
              <span className="text-slate-500">Mempool Monitor:</span>{" "}
              <span className="text-rose-400 font-semibold flex items-center gap-1.5 inline-flex">
                <span className="w-2 h-2 rounded-full bg-rose-500 animate-ping"></span>
                ACTIVE (CHAINLINK SYNC)
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* KPI Stats Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 font-mono">
        <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-4">
          <div className="text-slate-400 text-xs flex items-center gap-1 mb-1">
            <ShieldAlert className="w-3.5 h-3.5 text-rose-400" /> Active At-Risk Positions
          </div>
          <div className="text-xl sm:text-2xl font-bold text-white">
            {atRiskLoans.length} Loans Tracked
          </div>
          <div className="text-[11px] text-rose-400 mt-1">
            {atRiskLoans.filter(l => l.healthFactor < 1.0).length} Liquidatable now (HF &lt; 1.0)
          </div>
        </div>

        <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-4">
          <div className="text-slate-400 text-xs flex items-center gap-1 mb-1">
            <TrendingUp className="w-3.5 h-3.5 text-emerald-400" /> Instant Net Profit In Queue
          </div>
          <div className="text-xl sm:text-2xl font-bold text-emerald-400">
            ${totalLiquidatableProfit.toLocaleString(undefined, { maximumFractionDigits: 0 })} USD
          </div>
          <div className="text-[11px] text-slate-500 mt-1">Seizable via Flash Loan</div>
        </div>

        <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-4">
          <div className="text-slate-400 text-xs flex items-center gap-1 mb-1">
            <Zap className="w-3.5 h-3.5 text-amber-400" /> Avg Bonus Spread
          </div>
          <div className="text-xl sm:text-2xl font-bold text-amber-300">
            5.8% Discount
          </div>
          <div className="text-[11px] text-slate-500 mt-1">Seized collateral spread</div>
        </div>

        <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-4">
          <div className="text-slate-400 text-xs flex items-center gap-1 mb-1">
            <Radio className="w-3.5 h-3.5 text-cyan-400" /> Oracle Latency
          </div>
          <div className="text-xl sm:text-2xl font-bold text-cyan-300">
            0.82 sec
          </div>
          <div className="text-[11px] text-slate-500 mt-1">Pre-block deviation detection</div>
        </div>
      </div>

      {/* Main Grid: At-Risk Loans Feed & Flash Dispatcher */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Left Col: Live At-Risk Loans Table (7 cols) */}
        <div className="lg:col-span-7 space-y-4">
          <div className="bg-slate-900/80 border border-slate-800 rounded-xl overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 text-rose-400" />
                <h3 className="text-sm font-semibold text-white">Mempool & Oracle Liquidation Pipeline</h3>
              </div>
              <span className="text-[11px] font-mono text-slate-400">Health Factor &lt; 1.03</span>
            </div>

            <div className="divide-y divide-slate-800/70">
              {atRiskLoans.map((loan) => {
                const isLiquidatable = loan.healthFactor < 1.0;
                const isSelected = selectedLoanId === loan.id;
                return (
                  <div
                    key={loan.id}
                    onClick={() => setSelectedLoanId(loan.id)}
                    className={`p-4 cursor-pointer transition-colors ${
                      isSelected
                        ? "bg-slate-800/60 border-l-2 border-rose-500"
                        : "hover:bg-slate-800/20"
                    }`}
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-2 font-mono">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-white text-sm">
                            {loan.protocol} ({loan.chain})
                          </span>
                          <span className={`px-2 py-0.5 rounded text-[10px] font-bold border ${
                            isLiquidatable
                              ? "bg-rose-950 text-rose-300 border-rose-800 animate-pulse"
                              : "bg-amber-950 text-amber-300 border-amber-800"
                          }`}>
                            HF: {loan.healthFactor.toFixed(3)} {isLiquidatable ? "LIQUIDATABLE" : "NEAR RISK"}
                          </span>
                        </div>
                        <div className="text-xs text-slate-400 mt-1">
                          Borrower: <span className="text-slate-300">{loan.borrowerAddress.slice(0, 8)}...{loan.borrowerAddress.slice(-6)}</span>
                        </div>
                      </div>

                      <div className="text-right">
                        <div className="text-emerald-400 font-bold text-sm">
                          +${loan.estimatedNetProfitUsd.toLocaleString()} Net
                        </div>
                        <div className="text-[11px] text-slate-400">
                          Bonus: <span className="text-amber-300 font-semibold">+{loan.liquidationBonusPct}%</span>
                        </div>
                      </div>
                    </div>

                    {/* Position Details Bar */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px] font-mono text-slate-400 pt-2 border-t border-slate-800/50">
                      <div>
                        Collateral: <span className="text-slate-200">{loan.collateralAmount} {loan.collateralAsset}</span>
                      </div>
                      <div>
                        Debt Value: <span className="text-slate-200">${(loan.debtValueUsd / 1000).toFixed(0)}k {loan.debtAsset}</span>
                      </div>
                      <div>
                        Seizable Debt: <span className="text-cyan-300 font-semibold">${(loan.maxSeizableDebtUsd / 1000).toFixed(0)}k</span>
                      </div>
                      <div>
                        Oracle Dev: <span className="text-rose-400 font-semibold">{loan.oracleDeviationPct}%</span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right Col: Flash Loan Liquidation Dispatcher (5 cols) */}
        <div className="lg:col-span-5 space-y-6">
          
          <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-4 sm:p-5 font-mono text-xs">
            <div className="flex items-center justify-between mb-4 font-sans">
              <div className="flex items-center gap-2">
                <Flame className="w-4 h-4 text-rose-400" />
                <h3 className="text-sm font-semibold text-white">Atomic Flash Liquidation Dispatcher</h3>
              </div>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-rose-950 text-rose-300 border border-rose-800">
                1-Block Atomic
              </span>
            </div>

            {selectedLoan ? (
              <div className="space-y-4">
                <div className="p-3 bg-slate-950 border border-slate-800 rounded-lg space-y-2">
                  <div className="text-slate-400 text-[11px] uppercase tracking-wider">
                    Selected Loan Underwrite:
                  </div>
                  <div className="flex justify-between text-slate-200 text-xs">
                    <span>Protocol & Venue:</span>
                    <span className="font-bold text-white">{selectedLoan.protocol} on {selectedLoan.chain}</span>
                  </div>
                  <div className="flex justify-between text-slate-200 text-xs">
                    <span>Borrower Debt to Repay:</span>
                    <span className="text-cyan-300 font-semibold">${selectedLoan.maxSeizableDebtUsd.toLocaleString()} {selectedLoan.debtAsset}</span>
                  </div>
                  <div className="flex justify-between text-slate-200 text-xs">
                    <span>Discounted Collateral Seized:</span>
                    <span className="text-emerald-400 font-semibold">
                      ${(selectedLoan.maxSeizableDebtUsd * (1 + selectedLoan.liquidationBonusPct / 100)).toLocaleString()} {selectedLoan.collateralAsset}
                    </span>
                  </div>
                </div>

                {/* Economic Waterfall */}
                <div className="p-3 bg-rose-950/20 border border-rose-800/40 rounded-lg space-y-1.5 font-mono text-xs">
                  <div className="text-rose-300 font-semibold text-[11px] uppercase tracking-wider mb-1">
                    Atomic Flash Execution Economics:
                  </div>
                  <div className="flex justify-between text-slate-300">
                    <span>Gross Liquidation Bonus (+{selectedLoan.liquidationBonusPct}%):</span>
                    <span className="text-slate-100 font-semibold">+${selectedLoan.estimatedGrossProfitUsd.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between text-slate-400">
                    <span>Flash Loan Fee (Balancer/Morpho):</span>
                    <span className="text-rose-400">-${selectedLoan.estimatedFlashLoanFeeUsd.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between text-slate-400">
                    <span>DEX Swap Slippage (DEX aggregator):</span>
                    <span className="text-rose-400">-${selectedLoan.estimatedSwapSlippageUsd.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between text-slate-400">
                    <span>Priority Gas / MEV Protection:</span>
                    <span className="text-rose-400">-${selectedLoan.estimatedGasUsd.toFixed(2)}</span>
                  </div>
                  <div className="pt-2 border-t border-rose-800/40 flex justify-between text-sm font-bold">
                    <span className="text-white">Net Harvester Profit:</span>
                    <span className="text-emerald-400">+${selectedLoan.estimatedNetProfitUsd.toLocaleString()} USD</span>
                  </div>
                </div>

                {/* Priority Gas Gwei Slider for Frontrun Protection */}
                <div>
                  <div className="flex justify-between text-slate-400 text-[11px] mb-1">
                    <span>Mempool Priority Gas Fee (Frontrun Defense):</span>
                    <span className="text-slate-200 font-bold">{gasPriorityGwei} Gwei</span>
                  </div>
                  <input
                    type="range"
                    min="5"
                    max="100"
                    value={gasPriorityGwei}
                    onChange={(e) => setGasPriorityGwei(Number(e.target.value))}
                    className="w-full accent-rose-500 cursor-pointer"
                  />
                </div>

                {/* Dispatch Button */}
                <button
                  onClick={() => handleHarvest(selectedLoan.id)}
                  disabled={isHarvesting}
                  className={`w-full py-2.5 rounded-lg font-bold text-xs font-mono uppercase tracking-wider transition-all flex items-center justify-center gap-2 ${
                    isHarvesting
                      ? "bg-slate-800 text-slate-500 cursor-not-allowed"
                      : "bg-rose-600 hover:bg-rose-500 text-white shadow-lg shadow-rose-600/20 active:scale-[0.99]"
                  }`}
                >
                  {isHarvesting ? (
                    <>
                      <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
                      MINING ATOMIC FLASH LIQUIDATION...
                    </>
                  ) : (
                    <>
                      <Flame className="w-4 h-4 fill-current" />
                      DISPATCH FLASH LOAN LIQUIDATION ({selectedLoan.protocol})
                    </>
                  )}
                </button>

                {lastHarvestReceipt && (
                  <div className="p-3 bg-emerald-950/40 border border-emerald-500/40 rounded-lg text-emerald-300 text-[11px] space-y-1">
                    <div className="font-bold flex items-center gap-1 text-emerald-400">
                      <CheckCircle2 className="w-4 h-4" /> LIQUIDATION HARVESTED ON-CHAIN
                    </div>
                    <div>Debt Covered: ${lastHarvestReceipt.debtCoveredAmountUsd.toLocaleString()} {lastHarvestReceipt.debtCoveredAsset}</div>
                    <div className="font-bold text-white">Net Spread Pocketed: +${lastHarvestReceipt.netProfitUsd.toLocaleString()} USD</div>
                  </div>
                )}
              </div>
            ) : (
              <div className="text-center py-6 text-slate-500">
                No active loans selected.
              </div>
            )}
          </div>

          {/* Historical Liquidations Stream */}
          <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-4 font-mono text-xs">
            <div className="flex items-center justify-between mb-3 font-sans">
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-slate-400" />
                <h3 className="text-sm font-semibold text-white">Settled Liquidation Ledger</h3>
              </div>
              <span className="text-[10px] text-emerald-400 font-semibold">100% MEV Protected</span>
            </div>

            <div className="space-y-2">
              {history.map((h) => (
                <div key={h.id} className="p-2.5 bg-slate-950 border border-slate-800/80 rounded-lg space-y-1">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-bold text-slate-200">{h.protocol} ({h.chain})</span>
                    <span className="text-emerald-400 font-bold">+${h.netProfitUsd.toLocaleString()} Net</span>
                  </div>
                  <div className="text-slate-400 text-[11px]">
                    Covered ${h.debtCoveredAmountUsd.toLocaleString()} {h.debtCoveredAsset} → Seized {h.collateralSeizedAsset}
                  </div>
                  <div className="text-[10px] text-slate-500 truncate pt-1 border-t border-slate-800/40">
                    Tx: {h.txHash}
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
