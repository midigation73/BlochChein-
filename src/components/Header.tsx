import React from "react";
import { 
  ShieldCheck, 
  Activity, 
  Cpu, 
  Zap, 
  RefreshCw, 
  Globe, 
  Layers, 
  TrendingUp, 
  AlertTriangle,
  Wallet
} from "lucide-react";
import { SystemOverview } from "../types";

interface HeaderProps {
  systemOverview: SystemOverview | null;
  onRefresh: () => void;
  isAutoSimulating: boolean;
  onToggleSimulation: () => void;
  myWalletAddress?: string;
  onOpenTransfers?: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  systemOverview,
  onRefresh,
  isAutoSimulating,
  onToggleSimulation,
  myWalletAddress,
  onOpenTransfers,
}) => {
  return (
    <header className="border-b border-slate-800 bg-slate-900/90 backdrop-blur-md sticky top-0 z-50">
      {/* Top Ticker Bar */}
      <div className="px-4 py-1.5 bg-slate-950 border-b border-slate-800/60 flex flex-wrap items-center justify-between text-xs font-mono text-slate-400 gap-2">
        <div className="flex items-center gap-4 flex-wrap">
          <div className="flex items-center gap-1.5">
            <span className="relative flex h-2 w-2">
              <span className={`animate-ping absolute inline-flex h-full w-full rounded-full ${isAutoSimulating ? "bg-emerald-400 opacity-75" : "bg-amber-400 opacity-75"}`}></span>
              <span className={`relative inline-flex rounded-full h-2 w-2 ${isAutoSimulating ? "bg-emerald-500" : "bg-amber-500"}`}></span>
            </span>
            <span className="text-slate-200 font-semibold">BLOCK #{systemOverview?.blockNumber ? systemOverview.blockNumber.toLocaleString() : "20,849,120"}</span>
          </div>

          <span className="text-slate-700">|</span>

          {/* Gas indicators */}
          <div className="flex items-center gap-3">
            <span className="text-slate-400">GAS:</span>
            <span className="flex items-center gap-1 text-slate-300">
              <span className="w-1.5 h-1.5 rounded-full bg-blue-400"></span> Arb: {systemOverview?.networkGasGwei.arbitrum ?? "0.08"}g
            </span>
            <span className="flex items-center gap-1 text-slate-300">
              <span className="w-1.5 h-1.5 rounded-full bg-blue-500"></span> Base: {systemOverview?.networkGasGwei.base ?? "0.04"}g
            </span>
            <span className="flex items-center gap-1 text-slate-300">
              <span className="w-1.5 h-1.5 rounded-full bg-indigo-400"></span> Eth: {systemOverview?.networkGasGwei.ethereum ?? "12.4"}g
            </span>
          </div>

          <span className="text-slate-700 hidden sm:inline">|</span>

          {/* Active Networks */}
          <div className="hidden lg:flex items-center gap-2">
            <span className="text-slate-400">ROUTERS:</span>
            <span className="px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 text-[11px]">LayerZero OFT</span>
            <span className="px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 text-[11px]">Wormhole</span>
            <span className="px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 text-[11px]">Hyperliquid L1</span>
            <span className="px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 text-[11px]">EigenLayer AVS</span>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5 text-emerald-400">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>KEEPER BOTS: {systemOverview?.activeKeeperBots ?? 6} ONLINE</span>
          </div>
          <button
            onClick={onToggleSimulation}
            className={`px-2.5 py-0.5 rounded text-[11px] font-sans font-medium transition-colors whitespace-nowrap ${
              isAutoSimulating
                ? "bg-amber-500/20 text-amber-300 border border-amber-500/30 hover:bg-amber-500/30"
                : "bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 hover:bg-emerald-500/30"
            }`}
            title="Pause simulation to switch into Live On-Chain RPC & Real Contract Execution mode"
          >
            {isAutoSimulating ? "SIMULATOR ACTIVE (Pause for Live)" : "LIVE ON-CHAIN MODE ACTIVE"}
          </button>
        </div>
      </div>

      {/* Main Header Brand & Macro Metrics */}
      <div className="px-4 py-3 sm:px-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-cyan-600 to-indigo-700 p-0.5 shadow-lg shadow-cyan-500/10 flex items-center justify-center">
            <div className="w-full h-full bg-slate-950 rounded-[7px] flex items-center justify-center">
              <Cpu className="w-5 h-5 text-cyan-400" />
            </div>
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-lg font-bold tracking-tight text-white font-mono">
                QUANT<span className="text-cyan-400">DEFI</span> // INSTITUTIONAL SUITE
              </h1>
              <span className="px-2 py-0.5 rounded text-[10px] font-mono uppercase bg-cyan-950 text-cyan-300 border border-cyan-800/60 font-semibold tracking-wider">
                V3.8 MAINNET
              </span>
            </div>
            <p className="text-xs text-slate-400">
              Cross-Chain Arbitrage • Morpho Curators • LRT/AVS Stacking • Liquidation Harvester
            </p>
          </div>
        </div>

        {/* Macro KPI Strip */}
        <div className="flex items-center gap-3 sm:gap-6 flex-wrap font-mono">
          <div className="bg-slate-950/70 border border-slate-800/80 rounded-lg px-3 py-1.5">
            <div className="text-[10px] uppercase text-slate-400 flex items-center gap-1">
              <Layers className="w-3 h-3 text-cyan-400" /> Total Capital
            </div>
            <div className="text-sm sm:text-base font-bold text-white">
              ${systemOverview ? (systemOverview.totalCapitalManagedUsd / 1000000).toFixed(1) : "68.5"}M
            </div>
          </div>

          <div className="bg-slate-950/70 border border-slate-800/80 rounded-lg px-3 py-1.5">
            <div className="text-[10px] uppercase text-slate-400 flex items-center gap-1">
              <TrendingUp className="w-3 h-3 text-emerald-400" /> Blended APY
            </div>
            <div className="text-sm sm:text-base font-bold text-emerald-400">
              {systemOverview?.blendedNetAnnualizedApy ?? "12.85"}%
            </div>
          </div>

          <div className="bg-slate-950/70 border border-slate-800/80 rounded-lg px-3 py-1.5">
            <div className="text-[10px] uppercase text-slate-400 flex items-center gap-1">
              <Zap className="w-3 h-3 text-amber-400" /> 24h PnL / Yield
            </div>
            <div className="text-sm sm:text-base font-bold text-amber-300">
              +${systemOverview ? Math.round(systemOverview.totalDailyYieldUsd + systemOverview.arbitrageProfit24hUsd).toLocaleString() : "57,870"}
            </div>
          </div>

          {onOpenTransfers && (
            <button
              onClick={onOpenTransfers}
              className="px-3 py-2 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-sans font-bold transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0"
              title="Transfer funds from any club, vault, or pool to your wallet"
            >
              <Wallet className="w-3.5 h-3.5" />
              {myWalletAddress
                ? `Transfer → ${myWalletAddress.slice(0, 6)}...${myWalletAddress.slice(-4)}`
                : "Transfer to My Wallet"}
            </button>
          )}

          <button
            onClick={onRefresh}
            className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors border border-slate-700"
            title="Manual sync with block data"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>
      </div>
    </header>
  );
};
