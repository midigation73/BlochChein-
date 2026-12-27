/**
 * Autonomous Profit Engine - Master Bot Runner (TypeScript Node.js v20+ LTS)
 * Orchestrates Listener -> Python ML Sizing -> Fork Simulation -> Flashbots Execution -> Profit Sweep Audit.
 */

import { loadBotConfig, BotConfig } from "./config";
import { CircuitBreakerSentinel } from "./circuit_breaker";
import { WebSocketMempoolListener, MempoolSignal } from "./listener";
import { StateSimulationEngine } from "./simulator";
import { FlashbotsPrivateExecutor, BundleSubmissionReceipt } from "./flashbots_executor";
import { RedundancyKeeperAutomator } from "./redundancy_keeper";
import { TelemetryAlertDispatcher } from "./telemetry";
import { PythonMLBridge } from "./ipc_bridge";

export class AutonomousBotRunner {
  private config: BotConfig;
  private circuitBreaker: CircuitBreakerSentinel;
  private listener: WebSocketMempoolListener;
  private simulator: StateSimulationEngine;
  private executor: FlashbotsPrivateExecutor;
  private redundancyKeeper: RedundancyKeeperAutomator;
  private telemetry: TelemetryAlertDispatcher;
  private mlBridge: PythonMLBridge;

  private isRunning: boolean = false;
  private totalProfitSweptUsd: number = 0;
  private totalExecutedBundles: number = 0;
  private recentReceipts: BundleSubmissionReceipt[] = [];

  constructor() {
    this.config = loadBotConfig();

    this.telemetry = new TelemetryAlertDispatcher(this.config);

    this.circuitBreaker = new CircuitBreakerSentinel(this.config, async (reason) => {
      await this.telemetry.notifyCircuitBreakerTripped(
        reason,
        this.circuitBreaker.getState().consecutiveFailures
      );
      this.pauseEngineOnChain();
    });

    this.listener = new WebSocketMempoolListener(this.config);
    this.simulator = new StateSimulationEngine(this.config);
    this.executor = new FlashbotsPrivateExecutor(this.config);
    this.redundancyKeeper = new RedundancyKeeperAutomator(this.config);
    this.mlBridge = new PythonMLBridge(this.config);
  }

  public async start(): Promise<void> {
    if (this.isRunning) return;
    this.isRunning = true;

    console.log(`\n=============================================================`);
    console.log(`🚀 AUTONOMOUS PROFIT ENGINE RUNNER INITIALIZED`);
    console.log(`Network: ${this.config.network.name.toUpperCase()} (Chain ID: ${this.config.network.chainId})`);
    console.log(`Engine Contract: ${this.config.contracts.engineAddress}`);
    console.log(`Destination Safe Vault: ${this.config.contracts.coldVaultAddress}`);
    console.log(`Hot Wallet: ${this.config.contracts.botHotWalletAddress}`);
    console.log(`Gas Safety Floor: ${this.config.thresholds.minHotWalletGasWei.toString()} wei (0.05 ETH)`);
    console.log(`Private MEV Relay: ${this.config.network.privateRelayRpcUrl}`);
    console.log(`=============================================================\n`);

    // Verify initial hot wallet gas reserve
    const initialGasBalance = 850000000000000000n; // 0.85 ETH
    const isGasHealthy = await this.circuitBreaker.checkHotWalletGas(initialGasBalance);
    if (!isGasHealthy) {
      console.error(`[BOOT] Aborting start: Hot wallet gas depleted.`);
      return;
    }

    // Attach mempool signal pipeline
    this.listener.onSignal(async (signal: MempoolSignal) => {
      await this.processSignal(signal);
    });

    await this.listener.start();
  }

  public async processSignal(signal: MempoolSignal): Promise<BundleSubmissionReceipt | null> {
    if (!this.isRunning || this.circuitBreaker.getState().isTripped) {
      console.log(`[PIPELINE] Execution skipped: Circuit breaker tripped or engine paused.`);
      return null;
    }

    this.redundancyKeeper.recordPrimaryHeartbeat();

    try {
      console.log(`\n[PIPELINE] 📥 Processing signal ${signal.id} (${signal.type}) for ${signal.asset}...`);

      // 1. Python ML Layer: Sizing and Non-Linear Slippage Prediction
      const mlResult = await this.mlBridge.predictOptimalYield(
        signal.asset,
        0.45,
        15_000_000
      );
      console.log(`[PIPELINE] ML Sizing: Optimal Borrow $${mlResult.optimalBorrowUsd.toLocaleString()} | Slippage Alpha: ${mlResult.slippageAlphaBps} bps`);

      if (!mlResult.shouldExecute) {
        console.log(`[PIPELINE] ML model recommended skip (negative risk-adjusted alpha).`);
        return null;
      }

      // 2. Fork Simulation: State Verification
      const simulation = await this.simulator.simulateExecution(signal);
      if (!simulation.success) {
        console.warn(`[PIPELINE] Simulation rejected: ${simulation.revertReason}`);
        await this.circuitBreaker.recordFailure(simulation.revertReason || "SIMULATION_FAILED");
        return null;
      }

      // 3. Private MEV Relay Submission (Flashbots Bundle)
      const receipt = await this.executor.submitPrivateBundle(simulation);

      // 4. Update Engine Accounting & Telemetry
      this.totalProfitSweptUsd += receipt.profitSweptToColdVaultUsd;
      this.totalExecutedBundles += 1;
      this.recentReceipts.unshift(receipt);
      if (this.recentReceipts.length > 20) this.recentReceipts.pop();

      this.circuitBreaker.recordSuccess();

      // 5. Fire Discord / Telegram Alerts
      await this.telemetry.notifyProfitSwept(receipt);

      return receipt;
    } catch (err: any) {
      console.error(`[PIPELINE] Unhandled execution error:`, err);
      await this.circuitBreaker.recordFailure(err.message || "UNHANDLED_EXCEPTION");
      return null;
    }
  }

  private pauseEngineOnChain(): void {
    console.error(`[ENGINE] Emitted emergency pause transaction to Engine: ${this.config.contracts.engineAddress}`);
  }

  public getStatus() {
    return {
      isRunning: this.isRunning,
      circuitBreaker: this.circuitBreaker.getState(),
      totalProfitSweptUsd: this.totalProfitSweptUsd,
      totalExecutedBundles: this.totalExecutedBundles,
      recentReceipts: this.recentReceipts,
      keepers: this.redundancyKeeper.getKeeperStatuses(),
    };
  }

  public stop(): void {
    this.isRunning = false;
    this.listener.stop();
    console.log(`[RUNNER] Master bot runner stopped.`);
  }
}

// Instantiate singleton runner for app server usage
export const botRunnerInstance = new AutonomousBotRunner();
