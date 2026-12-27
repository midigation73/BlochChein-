import React from "react";
import { 
  BarChart3, 
  ArrowLeftRight, 
  Vault, 
  Layers, 
  Flame, 
  Bot, 
  Sparkles,
  AlertCircle,
  Cpu,
  Wallet
} from "lucide-react";

export type ActiveTab = "overview" | "arbitrage" | "morpho" | "lrt" | "liquidation" | "transfers" | "engine" | "copilot";

interface NavigationProps {
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  badgeCounts?: {
    arbCount?: number;
    morphoAlert?: boolean;
    lrtYield?: string;
    liquidatableCount?: number;
    clubCount?: number;
  };
}

export const Navigation: React.FC<NavigationProps> = ({
  activeTab,
  onSelectTab,
  badgeCounts = {}
}) => {
  const navItems = [
    {
      id: "overview" as ActiveTab,
      label: "Portfolio Terminal",
      subLabel: "Global Matrix",
      icon: BarChart3,
    },
    {
      id: "arbitrage" as ActiveTab,
      label: "1. Cross-Chain Arbitrage",
      subLabel: "Delta-Neutral & L2 Routing",
      icon: ArrowLeftRight,
      badge: badgeCounts.arbCount ? `${badgeCounts.arbCount} Opps` : undefined,
      badgeColor: "bg-cyan-500/20 text-cyan-300 border-cyan-500/30"
    },
    {
      id: "morpho" as ActiveTab,
      label: "2. Liquidity Curation",
      subLabel: "Morpho P2P Risk Vaults",
      icon: Vault,
      badge: badgeCounts.morphoAlert ? "Spike Risk" : undefined,
      badgeColor: "bg-amber-500/20 text-amber-300 border-amber-500/30",
      alert: badgeCounts.morphoAlert
    },
    {
      id: "lrt" as ActiveTab,
      label: "3. LRT & AVS Stacking",
      subLabel: "EigenLayer Yield Multiplier",
      icon: Layers,
      badge: badgeCounts.lrtYield || "11.7% APY",
      badgeColor: "bg-emerald-500/20 text-emerald-300 border-emerald-500/30"
    },
    {
      id: "liquidation" as ActiveTab,
      label: "4. Liquidation Harvester",
      subLabel: "HF < 1.0 Flash Arbitrage",
      icon: Flame,
      badge: badgeCounts.liquidatableCount ? `${badgeCounts.liquidatableCount} At Risk` : undefined,
      badgeColor: "bg-rose-500/20 text-rose-300 border-rose-500/30",
      alert: (badgeCounts.liquidatableCount ?? 0) > 0
    },
    {
      id: "transfers" as ActiveTab,
      label: "Club & Wallet Transfers",
      subLabel: "Pools & Direct Withdrawals",
      icon: Wallet,
      badge: badgeCounts.clubCount ? `${badgeCounts.clubCount} Clubs` : "Withdraw",
      badgeColor: "bg-emerald-500/20 text-emerald-300 border-emerald-500/30"
    },
    {
      id: "engine" as ActiveTab,
      label: "Autonomous Profit Engine",
      subLabel: "Solidity 0.8.24 & HFT Bot",
      icon: Cpu,
      badge: "Foundry / Safe",
      badgeColor: "bg-cyan-500/20 text-cyan-300 border-cyan-500/30"
    },
    {
      id: "copilot" as ActiveTab,
      label: "Quant Copilot AI",
      subLabel: "Gemini Stress Testing",
      icon: Bot,
      special: true
    }
  ];

  return (
    <nav className="border-b border-slate-800 bg-slate-950 px-4 sm:px-6 overflow-x-auto scrollbar-none">
      <div className="flex items-center gap-2 min-w-max py-2">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => onSelectTab(item.id)}
              className={`group relative flex items-center gap-2.5 px-3.5 py-2 rounded-lg text-left transition-all ${
                isActive
                  ? item.special 
                    ? "bg-gradient-to-r from-purple-950/80 to-indigo-950/80 text-white border border-purple-600/50 shadow-sm shadow-purple-500/10"
                    : "bg-slate-800/90 text-white border border-slate-700 shadow-sm"
                  : "text-slate-400 hover:text-slate-200 hover:bg-slate-900 border border-transparent"
              }`}
            >
              <div className={`p-1.5 rounded-md ${
                isActive 
                  ? item.special ? "bg-purple-600 text-white" : "bg-cyan-500/20 text-cyan-400" 
                  : "bg-slate-900 text-slate-500 group-hover:text-slate-300"
              }`}>
                <Icon className="w-4 h-4" />
              </div>

              <div>
                <div className="flex items-center gap-1.5">
                  <span className="text-xs font-semibold tracking-tight">{item.label}</span>
                  {item.alert && (
                    <span className="relative flex h-2 w-2">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75"></span>
                      <span className="relative inline-flex rounded-full h-2 w-2 bg-rose-500"></span>
                    </span>
                  )}
                  {item.badge && (
                    <span className={`text-[10px] font-mono px-1.5 py-0.2 rounded border font-medium ${item.badgeColor}`}>
                      {item.badge}
                    </span>
                  )}
                </div>
                <div className="text-[10px] text-slate-500 font-mono">{item.subLabel}</div>
              </div>

              {isActive && (
                <div className="absolute bottom-0 left-3 right-3 h-0.5 bg-gradient-to-r from-cyan-500 to-indigo-500 rounded-full" />
              )}
            </button>
          );
        })}
      </div>
    </nav>
  );
};
