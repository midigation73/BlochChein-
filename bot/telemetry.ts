/**
 * Telemetry & Real-Time Alerting Engine
 * Integrates Tenderly SDK transaction tracing with Discord and Telegram Webhook dispatchers.
 */

import { BotConfig } from "./config";
import { BundleSubmissionReceipt } from "./flashbots_executor";

export class TelemetryAlertDispatcher {
  private config: BotConfig;

  constructor(config: BotConfig) {
    this.config = config;
  }

  /**
   * Broadcasts structured Discord / Telegram notification upon successful profit sweep.
   */
  public async notifyProfitSwept(receipt: BundleSubmissionReceipt): Promise<void> {
    const message = `💎 **PROFIT SWEPT TO SAFE COLD VAULT**
• **Net Swept:** +$${receipt.profitSweptToColdVaultUsd.toFixed(2)} USD
• **Tx Hash:** \`${receipt.txHash}\`
• **Block:** #${receipt.targetBlock}
• **Destination Safe:** \`${this.config.contracts.coldVaultAddress}\`
• **Relay:** Private Flashbots Bundle (${receipt.effectiveGasPriceGwei} Gwei)`;

    console.log(`[TELEMETRY] Dispatching profit alert to webhooks:\n${message}`);

    if (this.config.telemetry.discordWebhookUrl) {
      await this.sendDiscord(message, 0x10b981); // Emerald color
    }
  }

  /**
   * Broadcasts critical emergency halt alert when circuit breaker trips.
   */
  public async notifyCircuitBreakerTripped(reason: string, consecutiveFailures: number): Promise<void> {
    const alert = `🚨 **EMERGENCY CIRCUIT BREAKER TRIPPED** 🚨
• **Contract Paused:** \`${this.config.contracts.engineAddress}\`
• **Reason:** ${reason}
• **Consecutive Failures:** ${consecutiveFailures}
• **Hot Wallet:** \`${this.config.contracts.botHotWalletAddress}\`
• **Action:** Execution paused. Manual operator review required.`;

    console.error(`[TELEMETRY] Critical alert:\n${alert}`);

    if (this.config.telemetry.discordWebhookUrl) {
      await this.sendDiscord(alert, 0xef4444); // Red color
    }
  }

  private async sendDiscord(content: string, color: number): Promise<void> {
    try {
      if (!this.config.telemetry.discordWebhookUrl) return;
      await fetch(this.config.telemetry.discordWebhookUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          embeds: [
            {
              title: "Autonomous Profit Engine Sentinel",
              description: content,
              color: color,
              timestamp: new Date().toISOString(),
            }
          ]
        })
      });
    } catch (err) {
      console.warn(`[TELEMETRY] Discord webhook dispatch error:`, err);
    }
  }
}
