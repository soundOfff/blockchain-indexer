export interface BotConfig {
  accountId: number;
  minAmount: number;
  maxAmount: number;
  minDelay: number;
  maxDelay: number;
  tokens: string[];
  allAccounts: number[];
}

export interface EngineConfig {
  numBots: number;
  minAmount: number;
  maxAmount: number;
  minDelay: number;
  maxDelay: number;
  duration?: number;
  continuous: boolean;
  tokens: string[];
}

export interface BotStats {
  accountId: number;
  transactionsSent: number;
  successCount: number;
  failureCount: number;
  swapCount: number;
  rateCheckCount: number;
  totalAmountSent: number;
  tokenDistribution: Record<string, number>;
  lastError?: string;
  uptime: number;
}

export interface OrchestratorConfig {
  botsPerWave: number;
  waveDuration: number;
  totalWaves: number;
  pauseBetweenWaves: number;
  minAmount: number;
  maxAmount: number;
  minDelay: number;
  maxDelay: number;
  tokens: string[];
}
