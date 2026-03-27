import { send, swap, getRate } from '../blockchain-client';
import { BotConfig, BotStats } from './types';
import { getRandomAccount, getRandomAmount, getRandomToken, getRandomDelay, getRandomTokenPair } from './randomizer';

export class Bot {
  private config: BotConfig;
  private isActive: boolean = false;
  private stats: BotStats;
  private startTime: number = 0;
  private recentFailures: number = 0;
  private circuitBreakerActive: boolean = false;

  constructor(config: BotConfig) {
    this.config = config;
    this.stats = {
      accountId: config.accountId,
      transactionsSent: 0,
      successCount: 0,
      failureCount: 0,
      swapCount: 0,
      rateCheckCount: 0,
      totalAmountSent: 0,
      tokenDistribution: {},
      uptime: 0
    };
  }

  async start(): Promise<void> {
    this.isActive = true;
    this.startTime = Date.now();
    await this.run();
  }

  stop(): void {
    this.isActive = false;
  }

  private async run(): Promise<void> {
    while (this.isActive) {
      try {
        if (this.circuitBreakerActive) {
          await new Promise(r => setTimeout(r, 5000));
          this.circuitBreakerActive = false;
          this.recentFailures = 0;
          continue;
        }

        await this.executeRandomAction();

        const delay = getRandomDelay(this.config.minDelay, this.config.maxDelay);
        await new Promise(r => setTimeout(r, delay));

      } catch (error) {
        this.recordFailure(error);
      }
    }
  }

  private async executeRandomAction(): Promise<void> {
    const roll = Math.random();

    if (roll < 0.50) {
      await this.executeRandomSend();
    } else if (roll < 0.90) {
      await this.executeRandomSwap();
    } else {
      await this.executeRateCheck();
    }
  }

  private async executeRandomSend(): Promise<void> {
    const to = getRandomAccount(this.config.accountId, this.config.allAccounts);
    const amount = getRandomAmount(this.config.minAmount, this.config.maxAmount);
    const token = getRandomToken(this.config.tokens);

    const botId = this.botId();
    const toId = String(to).padStart(2, '0');
    const ts = this.timestamp();

    console.log(`[${ts}] [BOT-${botId}] 💸 Sending ${amount} ${token.padEnd(5)} → Account ${toId}`);

    await send(this.config.accountId, to, amount, token);

    this.stats.transactionsSent++;
    this.stats.successCount++;
    this.stats.totalAmountSent += amount;
    this.trackToken(token);
    this.recentFailures = Math.max(0, this.recentFailures - 1);

    console.log(`[${this.timestamp()}] [BOT-${botId}] ✅ Send success (Total: ${this.stats.successCount})`);
  }

  private async executeRandomSwap(): Promise<void> {
    const [inToken, outToken] = getRandomTokenPair(this.config.tokens);
    const amount = getRandomAmount(this.config.minAmount, this.config.maxAmount);

    const botId = this.botId();
    const ts = this.timestamp();

    const rate = await getRate(inToken, outToken, amount);
    console.log(`[${ts}] [BOT-${botId}] 💱 Rate: ${amount} ${inToken} = ${rate.toFixed(4)} ${outToken}`);

    console.log(`[${this.timestamp()}] [BOT-${botId}] 🔄 Swapping ${amount} ${inToken} → ${outToken}`);
    await swap(this.config.accountId, inToken, outToken, amount);

    this.stats.transactionsSent++;
    this.stats.swapCount++;
    this.stats.totalAmountSent += amount;
    this.trackToken(inToken);
    this.recentFailures = Math.max(0, this.recentFailures - 1);

    console.log(`[${this.timestamp()}] [BOT-${botId}] ✅ Swap success (Swaps: ${this.stats.swapCount})`);
  }

  private async executeRateCheck(): Promise<void> {
    const [inToken, outToken] = getRandomTokenPair(this.config.tokens);
    const amount = getRandomAmount(this.config.minAmount, this.config.maxAmount);

    const botId = this.botId();
    const rate = await getRate(inToken, outToken, amount);

    this.stats.rateCheckCount++;

    console.log(`[${this.timestamp()}] [BOT-${botId}] 👀 Market check: ${amount} ${inToken} = ${rate.toFixed(4)} ${outToken} (Checks: ${this.stats.rateCheckCount})`);
  }

  private recordFailure(error: any): void {
    this.stats.transactionsSent++;
    this.stats.failureCount++;
    this.stats.lastError = error instanceof Error ? error.message : String(error);
    this.recentFailures++;

    const botId = this.botId();
    const ts = this.timestamp();
    const errorMsg = error instanceof Error ? error.message : String(error);
    console.log(`[${ts}] [BOT-${botId}] ❌ Failed: ${errorMsg}`);

    if (this.recentFailures >= 5) {
      this.circuitBreakerActive = true;
      console.log(`[${ts}] [BOT-${botId}] ⚠️  Circuit breaker activated - pausing for 5s`);
    }
  }

  private trackToken(token: string): void {
    if (!this.stats.tokenDistribution[token]) {
      this.stats.tokenDistribution[token] = 0;
    }
    this.stats.tokenDistribution[token]++;
  }

  private botId(): string {
    return String(this.config.accountId).padStart(2, '0');
  }

  private timestamp(): string {
    return new Date().toISOString().substring(11, 23);
  }

  getStats(): BotStats {
    this.stats.uptime = Date.now() - this.startTime;
    return { ...this.stats };
  }

  isRunning(): boolean {
    return this.isActive;
  }
}
