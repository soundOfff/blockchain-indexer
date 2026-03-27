import { Bot } from './bot';
import { EngineConfig, BotStats } from './types';

export class BotEngine {
  private config: EngineConfig;
  private bots: Bot[] = [];
  private isRunning: boolean = false;

  constructor(config: EngineConfig) {
    this.config = config;
  }

  async initialize(): Promise<void> {
    const allAccounts = Array.from({ length: this.config.numBots }, (_, i) => i);

    for (let i = 0; i < this.config.numBots; i++) {
      const bot = new Bot({
        accountId: i,
        minAmount: this.config.minAmount,
        maxAmount: this.config.maxAmount,
        minDelay: this.config.minDelay,
        maxDelay: this.config.maxDelay,
        tokens: this.config.tokens,
        allAccounts
      });
      this.bots.push(bot);
    }
  }

  async startAll(): Promise<void> {
    this.isRunning = true;
    const startPromises = this.bots.map(bot => bot.start());

    if (this.config.duration) {
      setTimeout(() => this.stopAll(), this.config.duration * 1000);
    }

    await Promise.allSettled(startPromises);
  }

  stopAll(): void {
    this.isRunning = false;
    this.bots.forEach(bot => bot.stop());
  }

  getAggregateStats(): BotStats[] {
    return this.bots.map(bot => bot.getStats());
  }

  getTotalStats(): {
    totalTransactions: number;
    totalSuccess: number;
    totalFailures: number;
    totalAmount: number;
  } {
    const stats = this.getAggregateStats();
    return {
      totalTransactions: stats.reduce((sum, s) => sum + s.transactionsSent, 0),
      totalSuccess: stats.reduce((sum, s) => sum + s.successCount, 0),
      totalFailures: stats.reduce((sum, s) => sum + s.failureCount, 0),
      totalAmount: stats.reduce((sum, s) => sum + s.totalAmountSent, 0)
    };
  }

  isEngineRunning(): boolean {
    return this.isRunning;
  }
}
