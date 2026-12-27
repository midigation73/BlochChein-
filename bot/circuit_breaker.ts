/**
 * Circuit Breaker & Safety Sentinel
 * Monitors hot wallet solvency, consecutive failure rates, and initiates programmatic halts.
 */

import { BotConfig } from "./config";

export interface CircuitBreakerState {
  isTripped: boolean;
  consecutiveFailures: number;
  lastTripReason: string | null;
  lastTripTimestamp: number | null;
  currentHotWalletBalanceWei: bigint;
}

export class CircuitBreakerSentinel {
  private config: BotConfig;
  private state: CircuitBreakerState;
  private onHaltCallback?: (reason: string) => Promise<void>;

  constructor(config: BotConfig, onHalt?: (reason: string) => Promise<void>) {
    this.config = config;
    this.onHaltCallback = onHalt;
    this.state = {
      isTripped: false,
      consecutiveFailures: 0,
      lastTripReason: null,
      lastTripTimestamp: null,
      currentHotWalletBalanceWei: 0n,
    };
  }

  public getState(): CircuitBreakerState {
    return { ...this.state };
  }

  /**
   * Evaluates hot wallet gas reserve against the safety threshold.
   * If depleted, immediately triggers circuit breaker halt.
   */
  public async checkHotWalletGas(balanceWei: bigint): Promise<boolean> {
    this.state.currentHotWalletBalanceWei = balanceWei;

    if (balanceWei < this.config.thresholds.minHotWalletGasWei) {
      const reason = `CRITICAL_GAS_DEPLETION: Current balance ${balanceWei.toString()} wei is below safety threshold ${this.config.thresholds.minHotWalletGasWei.toString()} wei.`;
      await this.triggerHalt(reason);
      return false;
    }

    return true;
  }

  /**
   * Increments consecutive failure counter. If counter >= 3, automatically triggers halt.
   */
  public async recordFailure(reason: string): Promise<void> {
    this.state.consecutiveFailures += 1;
    console.warn(`[CIRCUIT_BREAKER] Recorded failure (${this.state.consecutiveFailures}/${this.config.thresholds.maxConsecutiveFailures}): ${reason}`);

    if (this.state.consecutiveFailures >= this.config.thresholds.maxConsecutiveFailures) {
      await this.triggerHalt(`MAX_CONSECUTIVE_FAILURES_REACHED: ${this.state.consecutiveFailures} failures in sequence. Last reason: ${reason}`);
    }
  }

  /**
   * Resets consecutive failure counter upon successful execution and profit verification.
   */
  public recordSuccess(): void {
    if (this.state.consecutiveFailures > 0) {
      console.log(`[CIRCUIT_BREAKER] Cleared failure counter (was ${this.state.consecutiveFailures}). State healthy.`);
      this.state.consecutiveFailures = 0;
    }
  }

  /**
   * Triggers emergency halt sequence.
   */
  private async triggerHalt(reason: string): Promise<void> {
    this.state.isTripped = true;
    this.state.lastTripReason = reason;
    this.state.lastTripTimestamp = Date.now();

    console.error(`\n🚨🚨🚨 [EMERGENCY CIRCUIT BREAKER TRIPPED] 🚨🚨🚨`);
    console.error(`Reason: ${reason}`);
    console.error(`Timestamp: ${new Date(this.state.lastTripTimestamp).toISOString()}`);
    console.error(`Halting all off-chain execution routines.\n`);

    if (this.onHaltCallback) {
      try {
        await this.onHaltCallback(reason);
      } catch (err) {
        console.error(`[CIRCUIT_BREAKER] Error invoking onHalt callback:`, err);
      }
    }
  }

  /**
   * Manual operator reset after verifying hot wallet refuel and fixing transaction parameters.
   */
  public manualReset(): void {
    this.state.isTripped = false;
    this.state.consecutiveFailures = 0;
    this.state.lastTripReason = null;
    this.state.lastTripTimestamp = null;
    console.log(`[CIRCUIT_BREAKER] Manual reset performed by operator.`);
  }
}
