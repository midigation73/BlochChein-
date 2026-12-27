import React, { useState } from "react";
import { 
  ArrowLeftRight, 
  TrendingUp, 
  Zap, 
  ExternalLink, 
  Clock, 
  DollarSign, 
  ShieldCheck, 
  CheckCircle2, 
  AlertCircle,
  Play,
  Layers,
  Activity,
  Sliders
} from "lucide-react";
import { 
  ArbitrageOpportunity, 
  CrossChainAssetPrice, 
  PerpMarketFunding, 
  DeltaNeutralPosition 
} from "../../types";

interface ArbitrageModuleProps {
  opportunities: ArbitrageOpportunity[];
  prices: CrossChainAssetPrice[];
  fundingRates: PerpMarketFunding[];
  positions: DeltaNeutralPosition[];
  onExecuteArbitrage: (oppId: string, flashAmount: number) => Promise<any>;
  onOpenDeltaNeutral: (asset: string, sizeUsd: number, spotVenue: string, perpVenue: string) => Promise<any>;
}

export const ArbitrageModule: React.FC<ArbitrageModuleProps> = ({
  opportunities,
  prices,
  fundingRates,
  positions,
  onExecuteArbitrage,
  onOpenDeltaNeutral,
}) => {
  const [selectedOppId, setSelectedOppId] = useState<string>(opportunities[0]?.id || "");
  const [flashLoanAmount, setFlashLoanAmount] = useState<number>(1000000);
  const [flashLoanProvider, setFlashLoanProvider] = useState<string>("Balancer V2");
  const [slippageBps, setSlippageBps] = useState<number>(15);
  const [isExecuting, setIsExecuting] = useState<boolean>(false);
  const [lastReceipt, setLastReceipt] = useState<any>(null);

  // Delta neutral form state
  const [dnAsset, setDnAsset] = useState<string>("ETH");
  const [dnSizeUsd, setDnSizeUsd] = useState<number>(500000);
  const [dnSpotVenue, setDnSpotVenue] = useState<string>("Uniswap v3 (Arbitrum)");
  const [dnPerpVenue, setDnPerpVenue] = useState<string>("Hyperliquid Perp");
  const [isOpeningDn, setIsOpeningDn] = useState<boolean>(false);

  const selectedOpp = opportunities.find(o => o.id === selectedOppId) || opportunities[0];

  const handleExecute = async () => {
    if (!selectedOpp) return;
    setIsExecuting(true);
    try {
      const res = await onExecuteArbitrage(selectedOpp.id, flashLoanAmount);
      if (res && res.executionReceipt) {
        setLastReceipt(res.executionReceipt);
      }
    } catch (err) {
      console.error("Execution error", err);
    } finally {
      setIsExecuting(false);
    }
  };

  const handleOpenDeltaNeutral = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsOpeningDn(true);
    try {
      await onOpenDeltaNeutral(dnAsset, dnSizeUsd, dnSpotVenue, dnPerpVenue);
    } finally {
      setIsOpeningDn(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Strategy Concept Banner */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-4 sm:p-5 relative overflow-hidden">
        <div className="absolute -right-8 -top-8 w-44 h-44 bg-cyan-500/5 rounded-full blur-2xl pointer-events-none" />
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-cyan-400 text-xs font-mono font-semibold uppercase tracking-wider mb-1">
              <ArrowLeftRight className="w-4 h-4" /> Strategy Architecture 01
            </div>
            <h2 className="text-lg sm:text-xl font-bold text-white tracking-tight">
              Cross-Chain / Cross-Layer Arbitrage & Delta-Neutral Hedging
            </h2>
            <p className="text-xs sm:text-sm text-slate-400 mt-1 max-w-3xl">
              Exploiting price divergence across Layer 2s (Arbitrum, Base, Optimism) and Solana via cross-chain messaging routers. Captures continuous funding payments on decentralized order books (Hyperliquid, dYdX) with zero directional market risk.
            </p>
          </div>
          <div className="flex items-center gap-2 font-mono text-xs">
            <div className="px-3 py-2 rounded-lg bg-slate-950 border border-slate-800">
              <span className="text-slate-500">Router:</span>{" "}
              <span className="text-cyan-300 font-semibold">FlashLoan MultiChain V3</span>
            </div>
          </div>
        </div>
      </div>

      {/* Grid: 2 Columns */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Left Col: Live Pricing & Funding Matrix (7 cols) */}
        <div className="lg:col-span-7 space-y-6">
          
          {/* L2 Cross-Chain Price Feed Table */}
          <div className="bg-slate-900/80 border border-slate-800 rounded-xl overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Activity className="w-4 h-4 text-cyan-400" />
                <h3 className="text-sm font-semibold text-white">Cross-Chain Real-Time Spot Feed</h3>
              </div>
              <span className="text-[11px] font-mono text-slate-400">Synced via Native RPCs & Pyth</span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs font-mono">
                <thead className="bg-slate-950/60 text-slate-400 border-b border-slate-800">
                  <tr>
                    <th className="py-2.5 px-3">Asset</th>
                    <th className="py-2.5 px-3">Network</th>
                    <th className="py-2.5 px-3">Spot Price</th>
                    <th className="py-2.5 px-3">Liquidity Depth</th>
                    <th className="py-2.5 px-3">Spread to Base</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60 text-slate-200">
                  {prices.map((p, idx) => {
                    const basePrice = prices.find(x => x.asset === p.asset && x.chain === "Base")?.spotPrice || p.spotPrice;
                    const diff = p.spotPrice - basePrice;
                    const diffPct = ((diff / basePrice) * 100).toFixed(3);
                    return (
                      <tr key={`${p.asset}-${p.chain}-${idx}`} className="hover:bg-slate-800/40 transition-colors">
                        <td className="py-2.5 px-3 font-bold text-white flex items-center gap-1.5">
                          <span className="w-2 h-2 rounded-full bg-cyan-400"></span>
                          {p.asset}
                        </td>
                        <td className="py-2.5 px-3">
                          <span className="px-2 py-0.5 rounded bg-slate-800 text-slate-300 text-[11px]">
                            {p.chain}
                          </span>
                        </td>
                        <td className="py-2.5 px-3 font-semibold text-slate-100">
                          ${p.spotPrice.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                        </td>
                        <td className="py-2.5 px-3 text-slate-400">
                          ${(p.liquidityDepthUsd / 1000000).toFixed(1)}M
                        </td>
                        <td className="py-2.5 px-3">
                          {p.chain === "Base" ? (
                            <span className="text-slate-500">Benchmark</span>
                          ) : Number(diffPct) > 0 ? (
                            <span className="text-emerald-400 font-semibold">+{diffPct}%</span>
                          ) : (
                            <span className="text-rose-400 font-semibold">{diffPct}%</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Decentralized Perp Funding Matrix (Hyperliquid / dYdX) */}
          <div className="bg-slate-900/80 border border-slate-800 rounded-xl overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-emerald-400" />
                <h3 className="text-sm font-semibold text-white">Delta-Neutral Funding Yield Matrix</h3>
              </div>
              <span className="text-[11px] font-mono text-emerald-400 font-medium">8h Continuous Payments</span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs font-mono">
                <thead className="bg-slate-950/60 text-slate-400 border-b border-slate-800">
                  <tr>
                    <th className="py-2.5 px-3">Perp Market</th>
                    <th className="py-2.5 px-3">Venue</th>
                    <th className="py-2.5 px-3">Mark Price</th>
                    <th className="py-2.5 px-3">8h Funding Rate</th>
                    <th className="py-2.5 px-3">Annualized APY</th>
                    <th className="py-2.5 px-3">Open Interest</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60 text-slate-200">
                  {fundingRates.map((f, idx) => (
                    <tr key={`${f.asset}-${f.venue}-${idx}`} className="hover:bg-slate-800/40 transition-colors">
                      <td className="py-2.5 px-3 font-bold text-white">{f.asset}-PERP</td>
                      <td className="py-2.5 px-3">
                        <span className="px-1.5 py-0.5 rounded bg-purple-950/80 text-purple-300 border border-purple-800/50 text-[11px]">
                          {f.venue}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 font-semibold text-slate-100">
                        ${f.markPrice.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                      </td>
                      <td className="py-2.5 px-3 text-emerald-400 font-semibold">
                        +{(f.fundingRate8h * 100).toFixed(4)}%
                      </td>
                      <td className="py-2.5 px-3">
                        <span className="px-2 py-0.5 rounded bg-emerald-950 text-emerald-300 font-bold border border-emerald-800/50">
                          +{f.annualizedApy.toFixed(2)}% APY
                        </span>
                      </td>
                      <td className="py-2.5 px-3 text-slate-400">
                        ${(f.openInterestUsd / 1000000).toFixed(1)}M
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Active Delta-Neutral Hedged Positions */}
          <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-4">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-cyan-400" />
                <h3 className="text-sm font-semibold text-white">Active Delta-Neutral Positions</h3>
              </div>
              <span className="text-[11px] font-mono text-slate-400">Zero Directional Exposure</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {positions.map((pos) => (
                <div key={pos.id} className="p-3 bg-slate-950 border border-slate-800 rounded-lg space-y-2 font-mono text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-white text-sm flex items-center gap-1.5">
                      {pos.asset} Delta-Neutral
                      <span className="px-1.5 py-0.2 text-[10px] rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                        {pos.status}
                      </span>
                    </span>
                    <span className="text-emerald-400 font-bold">+{pos.currentAnnualizedYield.toFixed(1)}% APY</span>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-[11px] text-slate-400 pt-1 border-t border-slate-800/60">
                    <div>
                      <div>Long Spot:</div>
                      <div className="text-slate-200">{pos.spotVenue}</div>
                    </div>
                    <div>
                      <div>Short Perp:</div>
                      <div className="text-slate-200">{pos.perpVenue}</div>
                    </div>
                    <div>
                      <div>Position Size:</div>
                      <div className="text-slate-100 font-semibold">${pos.positionSizeUsd.toLocaleString()}</div>
                    </div>
                    <div>
                      <div>Funding Harvested:</div>
                      <div className="text-emerald-400 font-semibold">+${pos.fundingAccumulatedUsd.toLocaleString(undefined, { minimumFractionDigits: 2 })}</div>
                    </div>
                  </div>

                  <div className="pt-1 flex items-center justify-between text-[10px] text-slate-500">
                    <span>Delta: ±{pos.deltaExposure} (Neutral)</span>
                    <span>Duration: {pos.durationHours}h active</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

        </div>

        {/* Right Col: Flash Loan Cross-Chain Router & Execution Engine (5 cols) */}
        <div className="lg:col-span-5 space-y-6">
          
          {/* Flash Loan Cross-Chain Execution Module */}
          <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-4 sm:p-5">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <Zap className="w-4 h-4 text-amber-400" />
                <h3 className="text-sm font-semibold text-white">Cross-Chain Router & Flash Execution</h3>
              </div>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-cyan-950 text-cyan-300 border border-cyan-800">
                Atomic Arbitrage
              </span>
            </div>

            {/* Select Detected Opportunity */}
            <div className="space-y-4">
              <div>
                <label className="text-xs font-medium text-slate-300 mb-1.5 block">
                  Select Arbitrage Opportunity:
                </label>
                <div className="space-y-2">
                  {opportunities.map((opp) => (
                    <div
                      key={opp.id}
                      onClick={() => setSelectedOppId(opp.id)}
                      className={`p-3 rounded-lg border cursor-pointer transition-all ${
                        selectedOppId === opp.id
                          ? "bg-slate-800 border-cyan-500 shadow-sm"
                          : "bg-slate-950 border-slate-800 hover:border-slate-700"
                      }`}
                    >
                      <div className="flex items-center justify-between font-mono text-xs">
                        <span className="font-bold text-white flex items-center gap-2">
                          {opp.asset}: {opp.sourceChain} → {opp.targetChain}
                          <span className="text-[10px] px-1.5 py-0.2 rounded bg-slate-800 text-slate-400 font-normal">
                            {opp.bridgeRoute}
                          </span>
                        </span>
                        <span className="text-emerald-400 font-bold">
                          +${opp.netProfitUsd.toLocaleString()} Net
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-[11px] text-slate-400 mt-1.5 font-mono">
                        <span>Spread: +{opp.grossSpreadPct}%</span>
                        <span>Gas + Bridge: ${(opp.bridgeFeeUsd + opp.gasEstimatedUsd).toFixed(2)}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Flash Loan Parameters */}
              <div className="bg-slate-950 p-3.5 rounded-lg border border-slate-800 space-y-3 font-mono text-xs">
                <div>
                  <div className="flex justify-between text-slate-300 mb-1">
                    <span>Flash Loan Capital Size:</span>
                    <span className="font-bold text-white">${flashLoanAmount.toLocaleString()} USDC</span>
                  </div>
                  <div className="grid grid-cols-4 gap-1.5">
                    {[250000, 500000, 1000000, 2500000].map((amt) => (
                      <button
                        key={amt}
                        type="button"
                        onClick={() => setFlashLoanAmount(amt)}
                        className={`py-1 rounded text-[11px] font-semibold transition-colors ${
                          flashLoanAmount === amt
                            ? "bg-cyan-600 text-white"
                            : "bg-slate-800 text-slate-400 hover:bg-slate-700"
                        }`}
                      >
                        ${amt >= 1000000 ? `${amt / 1000000}M` : `${amt / 1000}k`}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 pt-2 border-t border-slate-800">
                  <div>
                    <label className="text-[11px] text-slate-400 block mb-1">Flash Loan Provider:</label>
                    <select
                      value={flashLoanProvider}
                      onChange={(e) => setFlashLoanProvider(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-800 rounded px-2 py-1.5 text-slate-200 text-xs focus:outline-none focus:border-cyan-500"
                    >
                      <option value="Balancer V2">Balancer V2 (0% fee)</option>
                      <option value="Morpho Blue">Morpho Blue (0% fee)</option>
                      <option value="Aave v3">Aave v3 (0.05% fee)</option>
                    </select>
                  </div>

                  <div>
                    <label className="text-[11px] text-slate-400 block mb-1">Max Slippage:</label>
                    <div className="flex items-center gap-1">
                      <input
                        type="number"
                        value={slippageBps}
                        onChange={(e) => setSlippageBps(Number(e.target.value))}
                        className="w-full bg-slate-900 border border-slate-800 rounded px-2 py-1.5 text-slate-200 text-xs focus:outline-none focus:border-cyan-500 font-mono"
                      />
                      <span className="text-slate-500 text-[11px]">bps</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Economic Fee & Profit Waterfall */}
              {selectedOpp && (
                <div className="p-3 bg-cyan-950/20 border border-cyan-800/40 rounded-lg space-y-1.5 font-mono text-xs">
                  <div className="text-cyan-300 font-semibold text-[11px] uppercase tracking-wider mb-1">
                    Atomic Execution Net Spread Waterfall:
                  </div>
                  <div className="flex justify-between text-slate-300">
                    <span>Gross Price Delta Spread:</span>
                    <span className="text-slate-100 font-semibold">
                      +${((selectedOpp.grossSpreadUsd * (flashLoanAmount / selectedOpp.capitalRequiredUsd))).toFixed(2)}
                    </span>
                  </div>
                  <div className="flex justify-between text-slate-400">
                    <span>Cross-Chain Messaging & Bridge Fee:</span>
                    <span className="text-rose-400">-${selectedOpp.bridgeFeeUsd.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between text-slate-400">
                    <span>L2 Gas & Batching Overhead:</span>
                    <span className="text-rose-400">-${selectedOpp.gasEstimatedUsd.toFixed(2)}</span>
                  </div>
                  <div className="pt-1.5 border-t border-cyan-800/40 flex justify-between text-sm font-bold">
                    <span className="text-white">Estimated Net Profit:</span>
                    <span className="text-emerald-400">
                      +${(
                        (selectedOpp.grossSpreadUsd * (flashLoanAmount / selectedOpp.capitalRequiredUsd)) -
                        selectedOpp.bridgeFeeUsd -
                        selectedOpp.gasEstimatedUsd
                      ).toFixed(2)} USD
                    </span>
                  </div>
                </div>
              )}

              {/* Action Button */}
              <button
                onClick={handleExecute}
                disabled={isExecuting || !selectedOpp}
                className={`w-full py-2.5 rounded-lg font-bold text-xs font-mono uppercase tracking-wider transition-all flex items-center justify-center gap-2 ${
                  isExecuting
                    ? "bg-slate-700 text-slate-400 cursor-not-allowed"
                    : "bg-cyan-500 hover:bg-cyan-400 text-slate-950 shadow-lg shadow-cyan-500/20 active:scale-[0.99]"
                }`}
              >
                {isExecuting ? (
                  <>
                    <span className="w-4 h-4 border-2 border-slate-950 border-t-transparent rounded-full animate-spin"></span>
                    DISPATCHING FLASH LOAN ROUTER...
                  </>
                ) : (
                  <>
                    <Play className="w-4 h-4 fill-current" />
                    EXECUTE FLASH-LOAN CROSS-CHAIN ARBITRAGE
                  </>
                )}
              </button>

              {/* Receipt Modal / Alert if executed */}
              {lastReceipt && (
                <div className="p-3 bg-emerald-950/40 border border-emerald-500/40 rounded-lg space-y-1 text-xs font-mono">
                  <div className="flex items-center gap-1.5 text-emerald-400 font-bold">
                    <CheckCircle2 className="w-4 h-4" /> ARBITRAGE MINED AT BLOCK #{lastReceipt.blockExecuted}
                  </div>
                  <div className="text-slate-300 text-[11px] truncate">
                    Tx: {lastReceipt.txHash}
                  </div>
                  <div className="flex justify-between text-emerald-300 pt-1 border-t border-emerald-900/60 font-semibold">
                    <span>Net Profit Pocketed:</span>
                    <span>+${lastReceipt.netProfitUsd.toLocaleString()} USD</span>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Delta-Neutral Position Deployer Form */}
          <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-4 sm:p-5">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-purple-400" />
                <h3 className="text-sm font-semibold text-white">Delta-Neutral Hedging Builder</h3>
              </div>
              <span className="text-[10px] font-mono text-purple-300">Spot + Short Perp</span>
            </div>

            <form onSubmit={handleOpenDeltaNeutral} className="space-y-3 font-mono text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-slate-400 text-[11px] block mb-1">Underlying Asset:</label>
                  <select
                    value={dnAsset}
                    onChange={(e) => setDnAsset(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded px-2 py-1.5 text-slate-200"
                  >
                    <option value="ETH">ETH (Spot + Perp)</option>
                    <option value="BTC">BTC (Spot + Perp)</option>
                    <option value="SOL">SOL (Spot + Perp)</option>
                  </select>
                </div>
                <div>
                  <label className="text-slate-400 text-[11px] block mb-1">Capital (USD):</label>
                  <input
                    type="number"
                    value={dnSizeUsd}
                    onChange={(e) => setDnSizeUsd(Number(e.target.value))}
                    className="w-full bg-slate-950 border border-slate-800 rounded px-2 py-1.5 text-slate-200"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-slate-400 text-[11px] block mb-1">Long Spot Venue:</label>
                  <select
                    value={dnSpotVenue}
                    onChange={(e) => setDnSpotVenue(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded px-2 py-1.5 text-slate-200"
                  >
                    <option value="Uniswap v3 (Arbitrum)">Uniswap v3 (Arbitrum)</option>
                    <option value="Aerodrome (Base)">Aerodrome (Base)</option>
                    <option value="Raydium (Solana)">Raydium (Solana)</option>
                  </select>
                </div>
                <div>
                  <label className="text-slate-400 text-[11px] block mb-1">Short Perp Venue:</label>
                  <select
                    value={dnPerpVenue}
                    onChange={(e) => setDnPerpVenue(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded px-2 py-1.5 text-slate-200"
                  >
                    <option value="Hyperliquid Perp">Hyperliquid Perp</option>
                    <option value="dYdX v4">dYdX v4</option>
                    <option value="Aevo">Aevo</option>
                  </select>
                </div>
              </div>

              <button
                type="submit"
                disabled={isOpeningDn}
                className="w-full py-2 rounded bg-purple-600 hover:bg-purple-500 text-white font-bold transition-all shadow-md shadow-purple-600/20"
              >
                {isOpeningDn ? "DEPLOYING DELTA-NEUTRAL PAIR..." : "DEPLOY DELTA-NEUTRAL HEDGE"}
              </button>
            </form>
          </div>

        </div>

      </div>
    </div>
  );
};
