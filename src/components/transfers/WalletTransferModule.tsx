import React, { useState, useEffect, useMemo } from "react";
import {
  Wallet,
  Send,
  ArrowRight,
  CheckCircle2,
  AlertCircle,
  Search,
  Plus,
  Copy,
  ExternalLink,
  RefreshCw,
  ShieldCheck,
  Database,
  Landmark,
  Code2
} from "lucide-react";
import { isAddress, getAddress } from "viem";
import type {
  BorrowingPool,
  FundSourceClub,
  WalletTransferRecord
} from "../../types";

interface WalletTransferModuleProps {
  clubs: FundSourceClub[];
  borrowingPools: BorrowingPool[];
  transferHistory: WalletTransferRecord[];
  myWalletAddress: string;
  onChangeMyWallet: (addr: string) => void;
  onConnectBrowserWallet: () => Promise<string | null>;
  browserWalletConnected: boolean;
  browserWalletBalanceEth: string | null;
  browserWalletChainId: number | null;
  onRefreshState: () => Promise<void> | void;
  onNotifyToast: (text: string, type: "success" | "error" | "warning") => void;
}

export const WalletTransferModule: React.FC<WalletTransferModuleProps> = ({
  clubs,
  borrowingPools,
  transferHistory,
  myWalletAddress,
  onChangeMyWallet,
  onConnectBrowserWallet,
  browserWalletConnected,
  browserWalletBalanceEth,
  browserWalletChainId,
  onRefreshState,
  onNotifyToast
}) => {
  const [walletDraft, setWalletDraft] = useState(myWalletAddress);
  const [selectedClubId, setSelectedClubId] = useState<string>(clubs[0]?.id || "club-safe-cold-vault");
  const [selectedAsset, setSelectedAsset] = useState<string>(clubs[0]?.primaryAsset || "USDC");
  const [amountUsd, setAmountUsd] = useState<string>("5000");
  const [categoryFilter, setCategoryFilter] = useState<string>("ALL");
  const [searchQuery, setSearchQuery] = useState<string>("");

  const [preparedPreview, setPreparedPreview] = useState<any>(null);
  const [isPreparing, setIsPreparing] = useState<boolean>(false);
  const [isTransferring, setIsTransferring] = useState<boolean>(false);
  const [showCalldata, setShowCalldata] = useState<boolean>(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Add Custom Club Form State
  const [showAddClub, setShowAddClub] = useState<boolean>(false);
  const [customClubName, setCustomClubName] = useState<string>("");
  const [customClubAddress, setCustomClubAddress] = useState<string>("");
  const [customClubChain, setCustomClubChain] = useState<string>("Arbitrum");
  const [customClubAsset, setCustomClubAsset] = useState<string>("USDC");
  const [customClubBalance, setCustomClubBalance] = useState<string>("25000");
  const [isAddingClub, setIsAddingClub] = useState<boolean>(false);

  useEffect(() => {
    setWalletDraft(myWalletAddress);
  }, [myWalletAddress]);

  const selectedClub = useMemo(
    () => clubs.find((c) => c.id === selectedClubId) || clubs[0],
    [clubs, selectedClubId]
  );

  useEffect(() => {
    if (selectedClub && !selectedClub.supportedAssets.includes(selectedAsset)) {
      setSelectedAsset(selectedClub.primaryAsset);
    }
  }, [selectedClub, selectedAsset]);

  const filteredClubs = useMemo(() => {
    return clubs.filter((club) => {
      const matchesCat = categoryFilter === "ALL" || club.category === categoryFilter;
      const q = searchQuery.trim().toLowerCase();
      const matchesSearch =
        !q ||
        club.name.toLowerCase().includes(q) ||
        club.protocol.toLowerCase().includes(q) ||
        club.chain.toLowerCase().includes(q) ||
        club.primaryAsset.toLowerCase().includes(q);
      return matchesCat && matchesSearch;
    });
  }, [clubs, categoryFilter, searchQuery]);

  const isWalletValid = Boolean(myWalletAddress && isAddress(myWalletAddress));
  const totalAvailableAcrossClubs = useMemo(
    () => clubs.reduce((acc, c) => acc + c.availableBalanceUsd, 0),
    [clubs]
  );

  const handleSaveWalletAddress = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = walletDraft.trim();
    if (!isAddress(trimmed)) {
      onNotifyToast("Please enter a valid 42-character EVM wallet address (0x...).", "error");
      return;
    }
    const checksummed = getAddress(trimmed);
    onChangeMyWallet(checksummed);
    setWalletDraft(checksummed);
    onNotifyToast(`Destination wallet saved: ${checksummed.slice(0, 6)}...${checksummed.slice(-4)}`, "success");
  };

  const handlePrepareTransfer = async (): Promise<any | null> => {
    if (!selectedClub) return null;
    if (!isWalletValid) {
      onNotifyToast("Connect your wallet or save a valid destination 0x address first.", "warning");
      return null;
    }
    const numAmount = Number(amountUsd);
    if (!Number.isFinite(numAmount) || numAmount <= 0) {
      onNotifyToast("Enter a valid transfer amount greater than $0.", "error");
      return null;
    }

    setIsPreparing(true);
    try {
      const res = await fetch("/api/transfers/prepare", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          clubId: selectedClub.id,
          asset: selectedAsset,
          amountUsd: numAmount,
          destinationWallet: myWalletAddress
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to prepare transfer calldata");
      setPreparedPreview(data.prepared);
      return data.prepared;
    } catch (err: any) {
      onNotifyToast(err.message, "error");
      setPreparedPreview(null);
      return null;
    } finally {
      setIsPreparing(false);
    }
  };

  const handleExecuteTransfer = async (useBrowserWallet: boolean) => {
    if (!selectedClub) return;
    if (!isWalletValid) {
      onNotifyToast("Please connect your wallet or enter your 0x destination wallet address.", "warning");
      return;
    }

    const numAmount = Number(amountUsd);
    if (!Number.isFinite(numAmount) || numAmount <= 0) {
      onNotifyToast("Enter a valid transfer amount greater than $0.", "error");
      return;
    }

    setIsTransferring(true);
    try {
      const prepared = await handlePrepareTransfer();
      if (!prepared) {
        setIsTransferring(false);
        return;
      }

      let txHashFromWallet: string | undefined;
      let executionMethod: "BROWSER_WALLET" | "CONTRACT_RELAY" = "CONTRACT_RELAY";

      if (useBrowserWallet) {
        const eth = (window as any).ethereum;
        if (!eth) {
          throw new Error("No browser wallet extension detected. Use Contract Relay or install MetaMask/Rabby.");
        }

        // Request chain switch if user's wallet is on another network
        const targetHexChainId = prepared.txRequest.chainId;
        try {
          const currentChainHex = await eth.request({ method: "eth_chainId" });
          if (currentChainHex?.toLowerCase() !== targetHexChainId.toLowerCase()) {
            await eth.request({
              method: "wallet_switchEthereumChain",
              params: [{ chainId: targetHexChainId }]
            });
          }
        } catch (switchErr: any) {
          throw new Error(`Please switch your wallet network to ${prepared.chain} (Chain ID ${prepared.chainId}) to sign.`);
        }

        const accounts = await eth.request({ method: "eth_requestAccounts" });
        const fromAccount = accounts?.[0];
        if (!fromAccount) {
          throw new Error("Wallet account authorization was declined.");
        }

        txHashFromWallet = await eth.request({
          method: "eth_sendTransaction",
          params: [
            {
              from: fromAccount,
              to: prepared.txRequest.to,
              data: prepared.txRequest.data,
              value: prepared.txRequest.value
            }
          ]
        });
        executionMethod = "BROWSER_WALLET";
      }

      const res = await fetch("/api/transfers/execute", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          clubId: selectedClub.id,
          asset: selectedAsset,
          amountUsd: numAmount,
          destinationWallet: myWalletAddress,
          txHashFromWallet,
          executionMethod
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Transfer execution failed");

      onNotifyToast(data.message, "success");
      setPreparedPreview(null);
      await onRefreshState();
    } catch (err: any) {
      onNotifyToast(err.message || "Transfer failed", "error");
    } finally {
      setIsTransferring(false);
    }
  };

  const handleAddCustomClub = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsAddingClub(true);
    try {
      const res = await fetch("/api/transfers/custom-club", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: customClubName,
          contractAddress: customClubAddress,
          chain: customClubChain,
          primaryAsset: customClubAsset,
          availableBalanceUsd: Number(customClubBalance)
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to add club");
      onNotifyToast(`Connected club "${data.club.name}" for direct wallet transfers.`, "success");
      setSelectedClubId(data.club.id);
      setShowAddClub(false);
      setCustomClubName("");
      setCustomClubAddress("");
      await onRefreshState();
    } catch (err: any) {
      onNotifyToast(err.message, "error");
    } finally {
      setIsAddingClub(false);
    }
  };

  const handleCopy = (val: string, id: string) => {
    navigator.clipboard.writeText(val);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1800);
  };

  const handleSelectPoolForTransfer = (pool: BorrowingPool) => {
    const matchingClub = clubs.find(
      (c) =>
        c.contractAddress.toLowerCase() === pool.poolAddress.toLowerCase() &&
        c.chain === pool.chain
    );
    if (matchingClub) {
      setSelectedClubId(matchingClub.id);
      setPreparedPreview(null);
      onNotifyToast(`Selected ${matchingClub.name} for wallet transfer`, "success");
    } else {
      // Pre-fill custom club modal with pool details so user can connect & withdraw from any pool
      setCustomClubName(`${pool.protocol} ${pool.asset} (${pool.chain})`);
      setCustomClubAddress(pool.poolAddress);
      setCustomClubChain(pool.chain);
      setCustomClubAsset(pool.asset.split(" ")[0].replace(/[^a-zA-Z0-9]/g, "") || "USDC");
      setShowAddClub(true);
    }
  };

  return (
    <div className="space-y-6">
      {/* My Wallet Destination Header */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-cyan-400 text-xs font-semibold tracking-wide mb-1">
              <Wallet className="w-4 h-4" />
              <span>Direct Club & Pool Withdrawals</span>
            </div>
            <h2 className="text-xl font-bold text-white tracking-tight">
              Transfer Funds From Any Club or Pool to Your Wallet
            </h2>
            <p className="text-xs sm:text-sm text-slate-400 mt-1 max-w-2xl">
              Withdraw profits or liquidity from any connected club, Morpho vault, Aave/Compound/Balancer borrowing pool, LRT restaking pool, or Safe Cold Vault directly to your own wallet address.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            <div className="px-4 py-2.5 rounded-lg bg-slate-950 border border-slate-800 font-mono tabular-nums">
              <div className="text-[11px] text-slate-400">Available Across All Clubs</div>
              <div className="text-base font-bold text-emerald-400">
                ${totalAvailableAcrossClubs.toLocaleString(undefined, { maximumFractionDigits: 2 })}
              </div>
            </div>

            <button
              type="button"
              onClick={onConnectBrowserWallet}
              className={`px-4 py-2.5 rounded-lg text-xs font-semibold transition-colors flex items-center justify-center gap-2 whitespace-nowrap shrink-0 border ${
                browserWalletConnected
                  ? "bg-emerald-500/15 text-emerald-300 border-emerald-500/40 hover:bg-emerald-500/25"
                  : "bg-cyan-500 text-slate-950 border-cyan-400 hover:bg-cyan-400"
              }`}
            >
              <Wallet className="w-4 h-4" />
              {browserWalletConnected
                ? `Connected (${myWalletAddress.slice(0, 6)}...${myWalletAddress.slice(-4)})`
                : "Connect Browser Wallet"}
            </button>
          </div>
        </div>

        {/* Manual / Destination Wallet Input Row */}
        <form
          onSubmit={handleSaveWalletAddress}
          className="mt-4 pt-4 border-t border-slate-800/80 flex flex-col md:flex-row items-stretch md:items-end gap-3"
        >
          <div className="flex-1">
            <label className="block text-xs font-medium text-slate-300 mb-1.5">
              My Destination Wallet Address (EVM 0x...)
            </label>
            <div className="relative">
              <input
                type="text"
                value={walletDraft}
                onChange={(e) => setWalletDraft(e.target.value)}
                placeholder="0x... Paste your MetaMask, Ledger, Safe, or mobile wallet address"
                className="w-full bg-slate-950 border border-slate-800 focus:border-cyan-500 rounded-lg px-3.5 py-2.5 text-xs font-mono text-white focus:outline-none"
              />
              {isWalletValid && walletDraft.trim().toLowerCase() === myWalletAddress.toLowerCase() && (
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[11px] font-mono text-emerald-400 flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" /> Verified
                </span>
              )}
            </div>
          </div>

          <button
            type="submit"
            className="px-4 py-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-700 text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
          >
            Set My Wallet Address
          </button>

          {browserWalletConnected && (
            <div className="px-3.5 py-2.5 rounded-lg bg-slate-950 border border-slate-800 text-xs font-mono text-slate-300 whitespace-nowrap shrink-0 tabular-nums">
              Chain #{browserWalletChainId ?? 42161} · {browserWalletBalanceEth ?? "0.0000"} ETH
            </div>
          )}
        </form>
      </div>

      {/* Main Split Grid: Club Directory (7 cols) & Transfer Dispatcher (5 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: All Transferable Clubs, Vaults & Pools */}
        <div className="lg:col-span-7 bg-slate-900/80 border border-slate-800 rounded-xl p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Landmark className="w-4 h-4 text-cyan-400" />
                Connected Clubs, Vaults & Pools ({filteredClubs.length})
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Select any club or pool below to withdraw funds directly to your wallet.
              </p>
            </div>

            <button
              type="button"
              onClick={() => setShowAddClub(!showAddClub)}
              className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-cyan-300 border border-slate-700 text-xs font-medium flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              {showAddClub ? "Close Custom Form" : "Add Any Club / Vault"}
            </button>
          </div>

          {/* Optional Custom Club / Vault Form */}
          {showAddClub && (
            <form
              onSubmit={handleAddCustomClub}
              className="p-4 rounded-lg bg-slate-950 border border-cyan-500/40 space-y-3 text-xs"
            >
              <div className="font-semibold text-cyan-300">Connect Any External Club or Vault Contract</div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-400 mb-1">Club / Vault Name</label>
                  <input
                    type="text"
                    required
                    value={customClubName}
                    onChange={(e) => setCustomClubName(e.target.value)}
                    placeholder="e.g., Alpha Syndicate Safe"
                    className="w-full bg-slate-900 border border-slate-800 rounded px-2.5 py-2 text-white focus:outline-none focus:border-cyan-500"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">Contract Address (0x...)</label>
                  <input
                    type="text"
                    required
                    value={customClubAddress}
                    onChange={(e) => setCustomClubAddress(e.target.value)}
                    placeholder="0x..."
                    className="w-full bg-slate-900 border border-slate-800 rounded px-2.5 py-2 font-mono text-white focus:outline-none focus:border-cyan-500"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">Network</label>
                  <select
                    value={customClubChain}
                    onChange={(e) => setCustomClubChain(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-800 rounded px-2.5 py-2 text-white focus:outline-none focus:border-cyan-500"
                  >
                    <option value="Arbitrum">Arbitrum One</option>
                    <option value="Base">Base</option>
                    <option value="Ethereum">Ethereum Mainnet</option>
                    <option value="Optimism">Optimism</option>
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-slate-400 mb-1">Asset</label>
                    <input
                      type="text"
                      value={customClubAsset}
                      onChange={(e) => setCustomClubAsset(e.target.value)}
                      placeholder="USDC"
                      className="w-full bg-slate-900 border border-slate-800 rounded px-2.5 py-2 font-mono text-white focus:outline-none focus:border-cyan-500"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-400 mb-1">Balance (USD)</label>
                    <input
                      type="number"
                      min="1"
                      step="any"
                      value={customClubBalance}
                      onChange={(e) => setCustomClubBalance(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-800 rounded px-2.5 py-2 font-mono text-white focus:outline-none focus:border-cyan-500"
                    />
                  </div>
                </div>
              </div>
              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={isAddingClub}
                  className="px-4 py-2 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-slate-950 font-bold transition-colors"
                >
                  {isAddingClub ? "Connecting..." : "Connect Club for Transfers"}
                </button>
              </div>
            </form>
          )}

          {/* Filter & Search Bar */}
          <div className="flex flex-col sm:flex-row gap-2.5">
            <div className="relative flex-1">
              <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search club, protocol, chain, or asset..."
                className="w-full bg-slate-950 border border-slate-800 rounded-lg pl-8 pr-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-500"
              />
            </div>

            <div className="flex items-center gap-1 bg-slate-950 p-1 rounded-lg border border-slate-800 overflow-x-auto scrollbar-none">
              {["ALL", "Cold Vault", "Curator Vault", "Borrowing Pool", "LRT / Restaking"].map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategoryFilter(cat)}
                  className={`px-2.5 py-1 rounded text-[11px] font-medium whitespace-nowrap transition-colors ${
                    categoryFilter === cat
                      ? "bg-slate-800 text-white"
                      : "text-slate-400 hover:text-slate-200"
                  }`}
                >
                  {cat === "ALL" ? "All Clubs" : cat}
                </button>
              ))}
            </div>
          </div>

          {/* Club List */}
          <div className="divide-y divide-slate-800/70 border border-slate-800 rounded-lg bg-slate-950/60 max-h-[460px] overflow-y-auto">
            {filteredClubs.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-400">
                No matching clubs or pools found. Try clearing your filter or add a custom club address.
              </div>
            ) : (
              filteredClubs.map((club) => {
                const isSelected = selectedClub?.id === club.id;
                return (
                  <button
                    key={club.id}
                    type="button"
                    onClick={() => {
                      setSelectedClubId(club.id);
                      setPreparedPreview(null);
                    }}
                    className={`w-full text-left p-3.5 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-2 ${
                      isSelected ? "bg-cyan-950/30" : "hover:bg-slate-900/60"
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className={`text-xs font-bold truncate ${isSelected ? "text-cyan-300" : "text-white"}`}>
                          {club.name}
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-400 mt-1 flex items-center gap-1.5 flex-wrap font-mono">
                        <span>{club.category}</span>
                        <span aria-hidden="true">·</span>
                        <span>{club.protocol}</span>
                        <span aria-hidden="true">·</span>
                        <span className="text-slate-300">{club.chain}</span>
                        <span aria-hidden="true">·</span>
                        <span>{club.contractAddress.slice(0, 6)}...{club.contractAddress.slice(-4)}</span>
                      </div>
                    </div>

                    <div className="text-left sm:text-right shrink-0 font-mono tabular-nums">
                      <div className="text-sm font-bold text-emerald-400">
                        ${club.availableBalanceUsd.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </div>
                      <div className="text-[11px] text-slate-400">
                        {club.primaryAsset} {club.apyPct > 0 ? `· ${club.apyPct}% APY` : "· Liquid"}
                      </div>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Right: Transfer Builder & Execution */}
        <div className="lg:col-span-5 bg-slate-900/90 border border-slate-800 rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-800">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Send className="w-4 h-4 text-cyan-400" />
              Transfer to My Wallet
            </h3>
            <span className="text-xs font-mono text-emerald-400">EVM Calldata Ready</span>
          </div>

          {selectedClub ? (
            <div className="space-y-4 text-xs">
              {/* Source -> Destination Summary */}
              <div className="p-3 rounded-lg bg-slate-950 border border-slate-800 space-y-2 font-mono">
                <div className="flex items-center justify-between">
                  <span className="text-slate-400">From Club / Pool</span>
                  <span className="text-white font-semibold truncate max-w-[220px]">{selectedClub.name}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-400">Network / Method</span>
                  <span className="text-cyan-300">{selectedClub.chain} · {selectedClub.withdrawMethod.split("(")[0]}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-400">Available Balance</span>
                  <span className="text-emerald-400 font-bold tabular-nums">
                    ${selectedClub.availableBalanceUsd.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                  </span>
                </div>
                <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between">
                  <span className="text-slate-400 flex items-center gap-1">
                    <ArrowRight className="w-3.5 h-3.5 text-cyan-400" /> To My Wallet
                  </span>
                  {isWalletValid ? (
                    <span className="text-emerald-300 font-semibold">
                      {myWalletAddress.slice(0, 8)}...{myWalletAddress.slice(-6)}
                    </span>
                  ) : (
                    <span className="text-amber-400">Set wallet address above</span>
                  )}
                </div>
              </div>

              {/* Asset & Amount Controls */}
              <div className="grid grid-cols-3 gap-3">
                <div className="col-span-1">
                  <label className="block text-slate-400 mb-1.5">Asset</label>
                  <select
                    value={selectedAsset}
                    onChange={(e) => {
                      setSelectedAsset(e.target.value);
                      setPreparedPreview(null);
                    }}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-2 text-xs font-mono text-white focus:outline-none focus:border-cyan-500"
                  >
                    {selectedClub.supportedAssets.map((a) => (
                      <option key={a} value={a}>
                        {a}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="col-span-2">
                  <label className="block text-slate-400 mb-1.5">Amount (USD Equivalent)</label>
                  <input
                    type="number"
                    min="0.01"
                    step="any"
                    value={amountUsd}
                    onChange={(e) => {
                      setAmountUsd(e.target.value);
                      setPreparedPreview(null);
                    }}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs font-mono text-white focus:outline-none focus:border-cyan-500 tabular-nums"
                  />
                </div>
              </div>

              {/* Quick Percentage Presets */}
              <div className="grid grid-cols-4 gap-2 font-mono">
                {[0.25, 0.5, 0.75, 1].map((pct) => (
                  <button
                    key={pct}
                    type="button"
                    onClick={() => {
                      const val = (selectedClub.availableBalanceUsd * pct).toFixed(2);
                      setAmountUsd(val);
                      setPreparedPreview(null);
                    }}
                    className="py-1.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px] font-semibold transition-colors"
                  >
                    {pct === 1 ? "MAX" : `${pct * 100}%`}
                  </button>
                ))}
              </div>

              {/* Preview Transaction Calldata Button */}
              <button
                type="button"
                onClick={handlePrepareTransfer}
                disabled={isPreparing}
                className="w-full py-2 px-4 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-semibold transition-colors flex items-center justify-center gap-2"
              >
                {isPreparing ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    Encoding ABI Calldata & Gas Estimate...
                  </>
                ) : (
                  <>
                    <Code2 className="w-3.5 h-3.5 text-cyan-400" />
                    Preview On-Chain Calldata & Gas
                  </>
                )}
              </button>

              {/* Prepared Transaction Preview */}
              {preparedPreview && (
                <div className="p-3 rounded-lg bg-slate-950 border border-cyan-500/30 space-y-2 font-mono text-[11px]">
                  <div className="flex justify-between text-slate-300">
                    <span>Estimated Token Output:</span>
                    <span className="text-white font-bold">{preparedPreview.amountToken}</span>
                  </div>
                  <div className="flex justify-between text-slate-400">
                    <span>Live Block #{preparedPreview.blockNumber}:</span>
                    <span>{preparedPreview.gasGwei} Gwei (~${preparedPreview.gasCostUsd})</span>
                  </div>
                  <div className="flex justify-between text-slate-400">
                    <span>Target Contract:</span>
                    <span className="text-cyan-300">
                      {preparedPreview.targetContract.slice(0, 8)}...{preparedPreview.targetContract.slice(-6)}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => setShowCalldata(!showCalldata)}
                    className="text-cyan-400 hover:text-cyan-300 underline text-[11px]"
                  >
                    {showCalldata ? "Hide Raw EVM Calldata" : "Inspect Raw EVM Calldata"}
                  </button>

                  {showCalldata && (
                    <div className="p-2 rounded bg-slate-900 border border-slate-800 text-[10px] text-slate-300 break-all max-h-24 overflow-y-auto">
                      {preparedPreview.encodedCalldata}
                    </div>
                  )}
                </div>
              )}

              {/* Execution Buttons */}
              <div className="space-y-2 pt-1">
                {browserWalletConnected && (
                  <button
                    type="button"
                    onClick={() => handleExecuteTransfer(true)}
                    disabled={isTransferring || !isWalletValid || selectedClub.availableBalanceUsd <= 0}
                    className="w-full py-2.5 px-4 rounded-lg bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-slate-950 font-bold text-xs transition-colors flex items-center justify-center gap-2"
                  >
                    <Wallet className="w-4 h-4" />
                    {isTransferring ? "Awaiting Wallet Signature..." : "Sign & Send Directly via My Wallet"}
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => handleExecuteTransfer(false)}
                  disabled={isTransferring || !isWalletValid || selectedClub.availableBalanceUsd <= 0}
                  className="w-full py-2.5 px-4 rounded-lg bg-cyan-500 hover:bg-cyan-400 disabled:opacity-50 text-slate-950 font-bold text-xs transition-colors flex items-center justify-center gap-2"
                >
                  {isTransferring ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin" />
                      Dispatching Transfer...
                    </>
                  ) : (
                    <>
                      <Send className="w-4 h-4" />
                      Transfer Funds to My Wallet
                    </>
                  )}
                </button>
              </div>
            </div>
          ) : (
            <div className="p-6 text-center text-xs text-slate-400">
              Select a club or pool on the left to begin a transfer.
            </div>
          )}
        </div>
      </div>

      {/* All Connected Borrowing & Flash-Loan Pools Table */}
      <div className="bg-slate-900/80 border border-slate-800 rounded-xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Database className="w-4 h-4 text-emerald-400" />
            <h3 className="text-sm font-bold text-white">
              All Connected Borrowing & Liquidity Pools ({borrowingPools.length})
            </h3>
          </div>
          <span className="text-xs font-mono text-emerald-400 flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4" /> Live RPC Feeds Connected (Arbitrum · Base · Ethereum · Optimism)
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs font-mono tabular-nums">
            <thead className="bg-slate-950/70 text-slate-400 border-b border-slate-800">
              <tr>
                <th className="py-2.5 px-4">Protocol & Pool</th>
                <th className="py-2.5 px-4">Network</th>
                <th className="py-2.5 px-4 text-right">Total Liquidity</th>
                <th className="py-2.5 px-4 text-right">Available</th>
                <th className="py-2.5 px-4 text-right">Supply / Borrow</th>
                <th className="py-2.5 px-4 text-right">Flash Fee</th>
                <th className="py-2.5 px-4 text-center">RPC Status</th>
                <th className="py-2.5 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 text-slate-200">
              {borrowingPools.map((pool) => (
                <tr key={pool.id} className="hover:bg-slate-800/30 transition-colors">
                  <td className="py-3 px-4">
                    <div className="font-bold text-white">{pool.protocol} — {pool.asset}</div>
                    <div className="text-[11px] text-slate-400 flex items-center gap-1.5">
                      <span>{pool.poolAddress.slice(0, 8)}...{pool.poolAddress.slice(-6)}</span>
                      <button
                        type="button"
                        onClick={() => handleCopy(pool.poolAddress, pool.id)}
                        className="hover:text-cyan-400"
                        title="Copy pool contract address"
                      >
                        {copiedId === pool.id ? (
                          <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                        ) : (
                          <Copy className="w-3 h-3" />
                        )}
                      </button>
                    </div>
                  </td>
                  <td className="py-3 px-4 text-slate-300">{pool.chain}</td>
                  <td className="py-3 px-4 text-right font-semibold text-white">
                    ${(pool.totalLiquidityUsd / 1_000_000).toFixed(1)}M
                  </td>
                  <td className="py-3 px-4 text-right text-cyan-300">
                    ${(pool.availableToBorrowUsd / 1_000_000).toFixed(1)}M
                  </td>
                  <td className="py-3 px-4 text-right">
                    <span className="text-emerald-400">{pool.supplyApy.toFixed(2)}%</span>
                    <span className="text-slate-500"> / </span>
                    <span className="text-amber-300">{pool.borrowApy.toFixed(2)}%</span>
                  </td>
                  <td className="py-3 px-4 text-right text-slate-300">
                    {pool.flashLoanAvailable ? `${pool.flashLoanFeeBps} bps` : "N/A"}
                  </td>
                  <td className="py-3 px-4 text-center">
                    <span className="text-emerald-400 font-semibold">
                      {pool.status} ({pool.rpcLatencyMs}ms)
                    </span>
                  </td>
                  <td className="py-3 px-4 text-right">
                    <button
                      type="button"
                      onClick={() => handleSelectPoolForTransfer(pool)}
                      className="px-2.5 py-1 rounded bg-slate-800 hover:bg-cyan-600 hover:text-slate-950 text-cyan-300 border border-slate-700 text-[11px] font-semibold transition-colors whitespace-nowrap"
                    >
                      Transfer Out
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Wallet Transfer Ledger */}
      <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-5">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-sm font-bold text-white">Confirmed Transfers to My Wallet</h3>
          <span className="text-xs font-mono text-slate-400">{transferHistory.length} Recorded</span>
        </div>

        {transferHistory.length === 0 ? (
          <div className="p-6 rounded-lg bg-slate-950 border border-slate-800/80 text-center text-xs text-slate-400">
            No transfers dispatched yet in this session. Select any club or pool above and click "Transfer Funds to My Wallet".
          </div>
        ) : (
          <div className="space-y-2.5 font-mono text-xs tabular-nums">
            {transferHistory.map((tx) => (
              <div
                key={tx.id}
                className="p-3 rounded-lg bg-slate-950 border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
              >
                <div className="space-y-0.5 min-w-0">
                  <div className="text-white font-bold flex items-center gap-2 flex-wrap">
                    <span>{tx.sourceClubName}</span>
                    <ArrowRight className="w-3.5 h-3.5 text-cyan-400" />
                    <span className="text-emerald-400">
                      {tx.destinationWallet.slice(0, 8)}...{tx.destinationWallet.slice(-6)}
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-400 flex items-center gap-2 flex-wrap">
                    <span>{tx.chain}</span>
                    <span>·</span>
                    <span>Block #{tx.blockNumber}</span>
                    <span>·</span>
                    <span>Gas ${tx.gasCostUsd}</span>
                    <span>·</span>
                    <span>{tx.executionMethod === "BROWSER_WALLET" ? "Signed via Wallet" : "Contract Relay"}</span>
                  </div>
                </div>

                <div className="flex items-center gap-4 shrink-0">
                  <div className="text-right">
                    <div className="text-emerald-400 font-bold">+${tx.amountUsd.toLocaleString()}</div>
                    <div className="text-[11px] text-slate-400">{tx.amountToken}</div>
                  </div>
                  <a
                    href={tx.explorerUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="p-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-cyan-400 border border-slate-800"
                    title="View transaction on block explorer"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
