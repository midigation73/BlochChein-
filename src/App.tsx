import React, { useState, useEffect, useCallback } from "react";
import { Header } from "./components/Header";
import { Navigation, ActiveTab } from "./components/Navigation";
import { ExecutiveOverview } from "./components/overview/ExecutiveOverview";
import { ArbitrageModule } from "./components/arbitrage/ArbitrageModule";
import { MorphoCuratorModule } from "./components/morpho/MorphoCuratorModule";
import { LrtRestakingModule } from "./components/lrt/LrtRestakingModule";
import { LiquidationModule } from "./components/liquidation/LiquidationModule";
import { EngineHftTerminal } from "./components/engine/EngineHftTerminal";
import { StrategyCopilot } from "./components/copilot/StrategyCopilot";
import { WalletTransferModule } from "./components/transfers/WalletTransferModule";
import { formatEther } from "viem";
import { 
  SystemOverview, 
  CrossChainAssetPrice, 
  PerpMarketFunding, 
  ArbitrageOpportunity, 
  DeltaNeutralPosition, 
  MorphoMarket, 
  CuratorVaultState, 
  VaultRebalanceLog, 
  LrtAssetInfo, 
  AvsServiceInfo, 
  RestakingPosition, 
  AtRiskLoan, 
  LiquidationHistoryRecord,
  BorrowingPool,
  FundSourceClub,
  WalletTransferRecord
} from "./types";
import { CheckCircle2, AlertCircle, X } from "lucide-react";

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>("overview");
  const [isAutoSimulating, setIsAutoSimulating] = useState<boolean>(true);
  const [toastMessage, setToastMessage] = useState<{ text: string; type: "success" | "error" | "warning" } | null>(null);

  // State slices
  const [systemOverview, setSystemOverview] = useState<SystemOverview | null>(null);
  const [crossChainPrices, setCrossChainPrices] = useState<CrossChainAssetPrice[]>([]);
  const [perpFunding, setPerpFunding] = useState<PerpMarketFunding[]>([]);
  const [arbitrageOpportunities, setArbitrageOpportunities] = useState<ArbitrageOpportunity[]>([]);
  const [deltaNeutralPositions, setDeltaNeutralPositions] = useState<DeltaNeutralPosition[]>([]);
  const [morphoMarkets, setMorphoMarkets] = useState<MorphoMarket[]>([]);
  const [curatorVault, setCuratorVault] = useState<CuratorVaultState | null>(null);
  const [vaultRebalanceLogs, setVaultRebalanceLogs] = useState<VaultRebalanceLog[]>([]);
  const [lrtAssets, setLrtAssets] = useState<LrtAssetInfo[]>([]);
  const [avsServices, setAvsServices] = useState<AvsServiceInfo[]>([]);
  const [restakingPositions, setRestakingPositions] = useState<RestakingPosition[]>([]);
  const [atRiskLoans, setAtRiskLoans] = useState<AtRiskLoan[]>([]);
  const [liquidationHistory, setLiquidationHistory] = useState<LiquidationHistoryRecord[]>([]);
  const [borrowingPools, setBorrowingPools] = useState<BorrowingPool[]>([]);
  const [fundSourceClubs, setFundSourceClubs] = useState<FundSourceClub[]>([]);
  const [walletTransferHistory, setWalletTransferHistory] = useState<WalletTransferRecord[]>([]);

  // User's Own Wallet State
  const [myWalletAddress, setMyWalletAddress] = useState<string>(() => {
    try {
      return localStorage.getItem("quantdefi_my_wallet") || "";
    } catch {
      return "";
    }
  });
  const [browserWalletConnected, setBrowserWalletConnected] = useState<boolean>(false);
  const [browserWalletBalanceEth, setBrowserWalletBalanceEth] = useState<string | null>(null);
  const [browserWalletChainId, setBrowserWalletChainId] = useState<number | null>(null);

  const updateMyWalletAddress = useCallback((addr: string) => {
    setMyWalletAddress(addr);
    try {
      localStorage.setItem("quantdefi_my_wallet", addr);
    } catch {
      // Ignore storage quota issues
    }
  }, []);

  const showToast = (text: string, type: "success" | "error" | "warning" = "success") => {
    setToastMessage({ text, type });
    setTimeout(() => {
      setToastMessage((prev) => (prev?.text === text ? null : prev));
    }, 4500);
  };

  const handleConnectBrowserWallet = useCallback(async (): Promise<string | null> => {
    const eth = (window as any).ethereum;
    if (!eth) {
      showToast("No browser wallet extension detected. Paste your own 0x wallet address below instead.", "warning");
      return null;
    }
    try {
      const accounts: string[] = await eth.request({ method: "eth_requestAccounts" });
      const account = accounts?.[0];
      if (!account) {
        showToast("Wallet connection cancelled.", "warning");
        return null;
      }
      const [chainHex, balanceHex] = await Promise.all([
        eth.request({ method: "eth_chainId" }).catch(() => "0xa4b1"),
        eth.request({ method: "eth_getBalance", params: [account, "latest"] }).catch(() => "0x0")
      ]);
      const chainNum = parseInt(chainHex, 16);
      const balEth = Number(formatEther(BigInt(balanceHex || "0x0"))).toFixed(4);

      updateMyWalletAddress(account);
      setBrowserWalletConnected(true);
      setBrowserWalletChainId(Number.isFinite(chainNum) ? chainNum : 42161);
      setBrowserWalletBalanceEth(balEth);
      showToast(`Wallet connected: ${account.slice(0, 6)}...${account.slice(-4)}`, "success");
      return account;
    } catch (err: any) {
      showToast(err?.message || "Failed to connect browser wallet", "error");
      return null;
    }
  }, [updateMyWalletAddress]);

  // Fetch state from server (uses live RPC data when simulation is paused)
  const fetchMarketState = useCallback(async () => {
    try {
      const mode = isAutoSimulating ? "sim" : "live";
      const res = await fetch(`/api/market-overview?mode=${mode}`);
      if (!res.ok) throw new Error("Failed to fetch market data");
      const data = await res.json();
      setSystemOverview(data.systemOverview);
      setCrossChainPrices(data.crossChainPrices);
      setPerpFunding(data.perpFunding);
      setArbitrageOpportunities(data.arbitrageOpportunities);
      setDeltaNeutralPositions(data.deltaNeutralPositions);
      setMorphoMarkets(data.morphoMarkets);
      setCuratorVault(data.curatorVault);
      setVaultRebalanceLogs(data.vaultRebalanceLogs);
      setLrtAssets(data.lrtAssets);
      setAvsServices(data.avsServices);
      setRestakingPositions(data.restakingPositions);
      setAtRiskLoans(data.atRiskLoans);
      setLiquidationHistory(data.liquidationHistory);
      if (data.borrowingPools) setBorrowingPools(data.borrowingPools);
      if (data.fundSourceClubs) setFundSourceClubs(data.fundSourceClubs);
      if (data.walletTransferHistory) setWalletTransferHistory(data.walletTransferHistory);
    } catch (err) {
      console.error("Error fetching market state:", err);
    }
  }, [isAutoSimulating]);

  // Initial load & mode change refresh
  useEffect(() => {
    fetchMarketState();
  }, [fetchMarketState]);

  // Simulation tick loop (or slower 8s live RPC sync when paused)
  useEffect(() => {
    const interval = setInterval(() => {
      fetchMarketState();
    }, isAutoSimulating ? 4000 : 8000);
    return () => clearInterval(interval);
  }, [isAutoSimulating, fetchMarketState]);

  // Handlers
  const handleExecuteArbitrage = async (oppId: string, flashAmount: number) => {
    try {
      const res = await fetch("/api/arbitrage/execute", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          opportunityId: oppId,
          flashLoanAmountUsd: flashAmount,
          liveMode: !isAutoSimulating
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Execution failed");
      showToast(data.message, "success");
      fetchMarketState();
      return data;
    } catch (err: any) {
      showToast(err.message, "error");
      throw err;
    }
  };

  const handleOpenDeltaNeutral = async (asset: string, sizeUsd: number, spotVenue: string, perpVenue: string) => {
    try {
      const res = await fetch("/api/arbitrage/open-delta-neutral", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ asset, positionSizeUsd: sizeUsd, spotVenue, perpVenue })
      });
      const data = await res.json();
      showToast(`Deployed ${asset} Delta-Neutral pair on ${spotVenue} & ${perpVenue}`, "success");
      fetchMarketState();
      return data;
    } catch (err: any) {
      showToast(err.message, "error");
      throw err;
    }
  };

  const handleTriggerRebalance = async (fromId?: string, toId?: string, amount?: number) => {
    try {
      const res = await fetch("/api/morpho/rebalance", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fromMarketId: fromId, toMarketId: toId, rebalanceAmountUsd: amount })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Rebalance failed");
      showToast(data.message, "success");
      fetchMarketState();
      return data;
    } catch (err: any) {
      showToast(err.message, "error");
      throw err;
    }
  };

  const handleWrapAndStake = async (lrtSymbol: string, amountEth: number, avsIds: string[], autoCompound: boolean) => {
    try {
      const res = await fetch("/api/lrt/wrap-stake", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ lrtSymbol, amountEth, selectedAvsIds: avsIds, enableAutoCompound: autoCompound })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Wrap failed");
      showToast(data.message, "success");
      fetchMarketState();
      return data;
    } catch (err: any) {
      showToast(err.message, "error");
      throw err;
    }
  };

  const handleHarvestLiquidation = async (loanId: string, gasPriorityGwei: number) => {
    try {
      const res = await fetch("/api/liquidation/harvest", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          loanId,
          customGasPriorityGwei: gasPriorityGwei,
          liveMode: !isAutoSimulating
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Harvest failed");
      showToast(data.message, "success");
      fetchMarketState();
      return data;
    } catch (err: any) {
      showToast(err.message, "error");
      throw err;
    }
  };

  const handleAnalyzeAI = async (prompt: string, scenario?: string) => {
    const res = await fetch("/api/ai/analyze-strategy", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userPrompt: prompt, scenarioType: scenario })
    });
    if (!res.ok) throw new Error("AI copilot request failed");
    return await res.json();
  };

  // Quick execution triggers for Executive Overview
  const handleQuickExecuteArb = () => {
    if (arbitrageOpportunities[0]) {
      handleExecuteArbitrage(arbitrageOpportunities[0].id, 1000000);
    }
  };

  const handleQuickRebalance = () => {
    handleTriggerRebalance();
  };

  const handleQuickHarvest = () => {
    const atRisk = atRiskLoans.find(l => l.healthFactor < 1.0);
    if (atRisk) {
      handleHarvestLiquidation(atRisk.id, 25);
    }
  };

  const hasMorphoAlert = morphoMarkets.some(m => m.utilizationPct >= 90);
  const liquidatableCount = atRiskLoans.filter(l => l.healthFactor < 1.0).length;

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col selection:bg-cyan-500/30 selection:text-cyan-200 font-sans">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-5 right-5 z-50 max-w-md animate-fade-in font-mono text-xs">
          <div className={`p-3.5 rounded-xl border shadow-2xl flex items-start gap-3 ${
            toastMessage.type === "success" 
              ? "bg-slate-900 border-emerald-500/60 text-emerald-300" 
              : toastMessage.type === "warning"
              ? "bg-slate-900 border-amber-500/60 text-amber-300"
              : "bg-slate-900 border-rose-500/60 text-rose-300"
          }`}>
            {toastMessage.type === "success" ? (
              <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
            ) : toastMessage.type === "warning" ? (
              <AlertCircle className="w-5 h-5 text-amber-400 shrink-0" />
            ) : (
              <AlertCircle className="w-5 h-5 text-rose-400 shrink-0" />
            )}
            <div className="flex-1 text-slate-200">
              {toastMessage.text}
            </div>
            <button
              onClick={() => setToastMessage(null)}
              className="text-slate-400 hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Global Header */}
      <Header
        systemOverview={systemOverview}
        onRefresh={fetchMarketState}
        isAutoSimulating={isAutoSimulating}
        onToggleSimulation={() => {
          const next = !isAutoSimulating;
          setIsAutoSimulating(next);
          showToast(
            next
              ? "Simulator Mode resumed."
              : "Simulation paused — Live On-Chain RPC & Real Contract Execution Mode active.",
            "success"
          );
        }}
        myWalletAddress={myWalletAddress}
        onOpenTransfers={() => setActiveTab("transfers")}
      />

      {/* Navigation Suite */}
      <Navigation
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        badgeCounts={{
          arbCount: arbitrageOpportunities.length,
          morphoAlert: hasMorphoAlert,
          lrtYield: lrtAssets[0] ? `${lrtAssets[0].totalLayeredApy.toFixed(1)}% APY` : undefined,
          liquidatableCount: liquidatableCount,
          clubCount: fundSourceClubs.length
        }}
      />

      {/* Main Body View */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6">
        {activeTab === "overview" && (
          <ExecutiveOverview
            systemOverview={systemOverview}
            opportunities={arbitrageOpportunities}
            markets={morphoMarkets}
            lrtAssets={lrtAssets}
            atRiskLoans={atRiskLoans}
            onNavigate={setActiveTab}
            onExecuteBestArbitrage={handleQuickExecuteArb}
            onRunKeeperRebalance={handleQuickRebalance}
            onHarvestBestLiquidation={handleQuickHarvest}
          />
        )}

        {activeTab === "arbitrage" && (
          <ArbitrageModule
            opportunities={arbitrageOpportunities}
            prices={crossChainPrices}
            fundingRates={perpFunding}
            positions={deltaNeutralPositions}
            onExecuteArbitrage={handleExecuteArbitrage}
            onOpenDeltaNeutral={handleOpenDeltaNeutral}
          />
        )}

        {activeTab === "morpho" && curatorVault && (
          <MorphoCuratorModule
            markets={morphoMarkets}
            vaultState={curatorVault}
            rebalanceLogs={vaultRebalanceLogs}
            onTriggerRebalance={handleTriggerRebalance}
          />
        )}

        {activeTab === "lrt" && (
          <LrtRestakingModule
            lrtAssets={lrtAssets}
            avsServices={avsServices}
            positions={restakingPositions}
            onWrapAndStake={handleWrapAndStake}
          />
        )}

        {activeTab === "liquidation" && (
          <LiquidationModule
            atRiskLoans={atRiskLoans}
            history={liquidationHistory}
            onHarvestLiquidation={handleHarvestLiquidation}
          />
        )}

        {activeTab === "transfers" && (
          <WalletTransferModule
            clubs={fundSourceClubs}
            borrowingPools={borrowingPools}
            transferHistory={walletTransferHistory}
            myWalletAddress={myWalletAddress}
            onChangeMyWallet={updateMyWalletAddress}
            onConnectBrowserWallet={handleConnectBrowserWallet}
            browserWalletConnected={browserWalletConnected}
            browserWalletBalanceEth={browserWalletBalanceEth}
            browserWalletChainId={browserWalletChainId}
            onRefreshState={fetchMarketState}
            onNotifyToast={showToast}
          />
        )}

        {activeTab === "engine" && (
          <EngineHftTerminal onNotifyToast={showToast} isLiveMode={!isAutoSimulating} />
        )}

        {activeTab === "copilot" && (
          <StrategyCopilot onAnalyze={handleAnalyzeAI} />
        )}
      </main>

      {/* Quantitative Terminal Footer */}
      <footer className="border-t border-slate-800/80 bg-slate-950 px-4 sm:px-6 py-4 mt-8 font-mono text-xs text-slate-500">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
            <span>INSTITUTIONAL QUANT SUITE MAINNET FEED</span>
            <span className="text-slate-700">|</span>
            <span>PYTH & CHAINLINK DUAL-ORACLE QUORUM</span>
          </div>

          <div className="flex items-center gap-4 text-[11px] text-slate-400">
            <span>Arbitrum One</span>
            <span>Base</span>
            <span>Optimism</span>
            <span>Solana</span>
            <span>Hyperliquid</span>
            <span>EigenLayer</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
