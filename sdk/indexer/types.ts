export interface IndexedBlock {
  id: number;
  timestamp: number;
  transactions: IndexedTransaction[];
}

export type IndexedTransaction =
  | SendTransaction
  | SwapTransaction;

export interface SendTransaction {
  type: 'Send';
  from: number;
  to: number;
  token: string;
  amount: number;
  blockId: number;
  blockTimestamp: number;
}

export interface SwapTransaction {
  type: 'Swap';
  account: number;
  inToken: string;
  outToken: string;
  amount: number;
  blockId: number;
  blockTimestamp: number;
}

export const TOKENS = ['USDC', 'USDT', 'ETH', 'BTC', 'NEX', 'DOGE', 'HYPE'];
export const NUM_ACCOUNTS = 20;
export const INITIAL_BALANCE_PER_TOKEN = 50000;
