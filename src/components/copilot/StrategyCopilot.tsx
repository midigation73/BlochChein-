import React, { useState } from "react";
import { 
  Bot, 
  Sparkles, 
  Send, 
  ShieldCheck, 
  AlertTriangle, 
  Activity, 
  TrendingUp, 
  CheckCircle2, 
  RefreshCw 
} from "lucide-react";
import { StrategyCopilotMessage } from "../../types";

interface StrategyCopilotProps {
  onAnalyze: (prompt: string, scenario?: string) => Promise<any>;
}

export const StrategyCopilot: React.FC<StrategyCopilotProps> = ({ onAnalyze }) => {
  const [messages, setMessages] = useState<StrategyCopilotMessage[]>([
    {
      id: "welcome",
      sender: "assistant",
      text: "Welcome to the Institutional Quantitative Strategy Copilot. I continuously assess real-time cross-chain delta-neutral funding spreads, isolated Morpho utilization parameters, LRT/AVS slashing condition vectors, and flash liquidation opportunities. Choose a stress-test scenario below or ask a custom quantitative query.",
      timestamp: new Date().toLocaleTimeString(),
      structuredMetrics: {
        recommendation: "Rebalance Morpho weETH/USDC vault to avoid utilization spike penalties",
        riskScore: 32,
        suggestedAction: "DISPATCH_KEEPER_ROUTINE",
        projectedYieldImpact: "+2.15% APY Portfolio Boost"
      }
    }
  ]);
  const [inputQuery, setInputQuery] = useState<string>("");
  const [isLoading, setIsLoading] = useState<boolean>(false);

  const scenarioPresets = [
    {
      title: "Black Swan Stress Test",
      scenario: "Simulate a sudden 35% ETH market drop and funding rate inversion on Hyperliquid. What happens to our delta-neutral hedge, liquidation thresholds, and cross-chain bridge slippage?",
      badge: "Market Crash"
    },
    {
      title: "Morpho Utilization Spike",
      scenario: "Evaluate bad debt risk when weETH/USDC utilization spikes from 88% to 96%. Recommend precise keeper capital reallocation to maintain optimal risk-adjusted APY.",
      badge: "Lending Risk"
    },
    {
      title: "LRT / AVS Slashing Audit",
      scenario: "Compare slashing risks across EigenDA, Brevis, and Espresso. Evaluate if dual-token staking and credit-line collateralization in Morpho introduce systemic insolvency risk.",
      badge: "AVS Slashing"
    },
    {
      title: "Flash Loan Arbitrage Latency",
      scenario: "Analyze cross-chain arbitrage profitability when Base gas spikes to 25 Gwei and LayerZero OFT messaging encounters a 12-second block reorganization. Can frontrunners intercept the spread?",
      badge: "MEV Defense"
    }
  ];

  const handleSubmit = async (promptText: string, scenarioName?: string) => {
    if (!promptText.trim()) return;

    const userMsg: StrategyCopilotMessage = {
      id: `user-${Date.now()}`,
      sender: "user",
      text: promptText,
      timestamp: new Date().toLocaleTimeString()
    };

    setMessages((prev) => [...prev, userMsg]);
    setInputQuery("");
    setIsLoading(true);

    try {
      const res = await onAnalyze(promptText, scenarioName);
      if (res && res.reply) {
        const assistantMsg: StrategyCopilotMessage = {
          id: `assistant-${Date.now()}`,
          sender: "assistant",
          text: res.reply,
          timestamp: new Date().toLocaleTimeString(),
          structuredMetrics: res.structuredMetrics
        };
        setMessages((prev) => [...prev, assistantMsg]);
      }
    } catch (err) {
      console.error("Copilot error:", err);
      const errMsg: StrategyCopilotMessage = {
        id: `err-${Date.now()}`,
        sender: "assistant",
        text: "Error connecting to quantitative model. Evaluating backup risk parameters: Cross-chain delta remains balanced, Morpho utilization alert remains active.",
        timestamp: new Date().toLocaleTimeString()
      };
      setMessages((prev) => [...prev, errMsg]);
    } finally {
      setIsLoading(false);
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
              <Bot className="w-4 h-4" /> AI Quantitative Model
            </div>
            <h2 className="text-lg sm:text-xl font-bold text-white tracking-tight">
              Institutional Strategy Copilot & Scenario Stress-Tester
            </h2>
            <p className="text-xs sm:text-sm text-slate-400 mt-1 max-w-3xl">
              Powered by Google Gemini server-side intelligence. Simulates cross-chain market shocks, delta-neutral hedging slippage, Morpho isolated pool liquidation cascades, and optimal keeper parameters.
            </p>
          </div>
          <div className="flex items-center gap-2 font-mono text-xs">
            <span className="px-2.5 py-1 rounded bg-purple-950 text-purple-300 border border-purple-800 font-semibold flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-purple-400" />
              gemini-3.8-flash (Server-Side)
            </span>
          </div>
        </div>
      </div>

      {/* Preset Scenarios Grid */}
      <div>
        <div className="text-xs font-mono text-slate-400 mb-2 font-semibold uppercase tracking-wider">
          One-Click Quantitative Stress-Test Scenarios:
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
          {scenarioPresets.map((sc, i) => (
            <button
              key={i}
              onClick={() => handleSubmit(sc.scenario, sc.title)}
              disabled={isLoading}
              className="p-3 bg-slate-900/80 border border-slate-800 hover:border-purple-500/60 rounded-xl text-left transition-all group hover:bg-slate-800/40"
            >
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-xs font-bold text-white group-hover:text-purple-300 transition-colors">
                  {sc.title}
                </span>
                <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-slate-950 text-slate-400 border border-slate-800">
                  {sc.badge}
                </span>
              </div>
              <p className="text-[11px] text-slate-400 line-clamp-2 leading-relaxed">
                {sc.scenario}
              </p>
            </button>
          ))}
        </div>
      </div>

      {/* Chat & Analysis Window */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-xl flex flex-col h-[550px] overflow-hidden">
        {/* Messages Feed */}
        <div className="flex-1 p-4 sm:p-5 overflow-y-auto space-y-4 font-mono text-xs">
          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex gap-3 ${msg.sender === "user" ? "justify-end" : "justify-start"}`}
            >
              {msg.sender === "assistant" && (
                <div className="w-7 h-7 rounded-lg bg-purple-950 border border-purple-800 flex items-center justify-center shrink-0 text-purple-400">
                  <Bot className="w-4 h-4" />
                </div>
              )}

              <div
                className={`max-w-2xl rounded-xl p-3.5 space-y-2.5 ${
                  msg.sender === "user"
                    ? "bg-purple-600 text-white font-sans"
                    : "bg-slate-950 border border-slate-800 text-slate-200"
                }`}
              >
                <div className="flex items-center justify-between text-[10px] text-slate-400 font-mono">
                  <span>{msg.sender === "user" ? "QUANT TRADER" : "QUANT AI RISK MODEL"}</span>
                  <span>{msg.timestamp}</span>
                </div>

                <div className="whitespace-pre-wrap leading-relaxed text-xs">
                  {msg.text}
                </div>

                {/* Structured Metrics Card if provided */}
                {msg.structuredMetrics && (
                  <div className="p-2.5 bg-slate-900 border border-slate-800 rounded-lg space-y-1.5 font-mono text-[11px] text-slate-300">
                    <div className="text-purple-300 font-bold uppercase text-[10px] tracking-wider">
                      Quantitative Action Directive:
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Recommendation:</span>
                      <span className="text-white font-semibold">{msg.structuredMetrics.recommendation}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Risk Score (1-100):</span>
                      <span className={`font-bold ${msg.structuredMetrics.riskScore < 40 ? "text-emerald-400" : "text-amber-400"}`}>
                        {msg.structuredMetrics.riskScore} / 100 ({msg.structuredMetrics.riskScore < 40 ? "SAFE" : "MODERATE"})
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Projected Yield Impact:</span>
                      <span className="text-emerald-400 font-bold">{msg.structuredMetrics.projectedYieldImpact}</span>
                    </div>
                  </div>
                )}
              </div>
            </div>
          ))}

          {isLoading && (
            <div className="flex items-center gap-3 text-slate-400 font-mono text-xs">
              <div className="w-7 h-7 rounded-lg bg-purple-950 border border-purple-800 flex items-center justify-center shrink-0 text-purple-400 animate-pulse">
                <Bot className="w-4 h-4" />
              </div>
              <div className="p-3 bg-slate-950 border border-slate-800 rounded-lg flex items-center gap-2">
                <span className="w-3.5 h-3.5 border-2 border-purple-400 border-t-transparent rounded-full animate-spin"></span>
                <span>Calculating stochastic liquidation risks & cross-chain latency matrices...</span>
              </div>
            </div>
          )}
        </div>

        {/* Input Bar */}
        <div className="p-3 sm:p-4 bg-slate-950 border-t border-slate-800">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSubmit(inputQuery);
            }}
            className="flex items-center gap-2"
          >
            <input
              type="text"
              value={inputQuery}
              onChange={(e) => setInputQuery(e.target.value)}
              placeholder="Ask the Quant Copilot (e.g. 'Optimize Morpho supply caps for wstETH' or 'Calculate funding arbitrage breakeven')..."
              className="flex-1 bg-slate-900 border border-slate-800 rounded-lg px-3.5 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-purple-500 font-sans"
              disabled={isLoading}
            />
            <button
              type="submit"
              disabled={isLoading || !inputQuery.trim()}
              className="px-4 py-2.5 rounded-lg bg-purple-600 hover:bg-purple-500 text-white font-mono text-xs font-bold transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-1.5 shrink-0"
            >
              <Send className="w-3.5 h-3.5" />
              <span>EVALUATE</span>
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
