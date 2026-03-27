import {
  IndexedBlock, IndexedTransaction, SendTransaction, SwapTransaction,
  TOKENS, NUM_ACCOUNTS, INITIAL_BALANCE_PER_TOKEN
} from './types';

export class IndexerStore {
  private blockById: Map<number, IndexedBlock> = new Map();
  private txsByAccount: Map<number, IndexedTransaction[]> = new Map();
  private txsByToken: Map<string, IndexedTransaction[]> = new Map();
  private txsByBlock: Map<number, IndexedTransaction[]> = new Map();
  private accountBalances: Map<number, Map<string, number>> = new Map();
  private volumeByToken: Map<string, number> = new Map();
  private _lastIndexedBlockId: number = -1;
  private _totalTransactions: number = 0;
  private _maxBlockId: number = -1;

  constructor() {
    this.initializeBalances();
  }

  private initializeBalances(): void {
    for (let i = 0; i < NUM_ACCOUNTS; i++) {
      const balances = new Map<string, number>();
      for (const token of TOKENS) {
        balances.set(token, INITIAL_BALANCE_PER_TOKEN);
      }
      this.accountBalances.set(i, balances);
    }

    for (const token of TOKENS) {
      this.volumeByToken.set(token, 0);
    }
  }

  addBlock(rawBlock: any): void {
    const blockId = rawBlock.id as number;

    // Skip already indexed blocks
    if (this.blockById.has(blockId)) return;

    const transactions = this.normalizeTransactions(rawBlock.transactions, blockId, rawBlock.timestamp);

    const block: IndexedBlock = {
      id: blockId,
      timestamp: rawBlock.timestamp,
      transactions
    };

    // Store block
    this.blockById.set(blockId, block);
    this.txsByBlock.set(blockId, transactions);

    // Index each transaction
    for (const tx of transactions) {
      this._totalTransactions++;
      this.indexTransaction(tx);
      this.updateBalances(tx);
    }

    // Update cursor
    if (blockId > this._maxBlockId) {
      this._maxBlockId = blockId;
    }
    this._lastIndexedBlockId = this._maxBlockId;
  }

  private normalizeTransactions(rawTxs: any[], blockId: number, blockTimestamp: number): IndexedTransaction[] {
    return rawTxs.map(tx => {
      if (tx.Send) {
        return {
          type: 'Send' as const,
          from: tx.Send.from,
          to: tx.Send.to,
          token: tx.Send.token,
          amount: tx.Send.amount,
          blockId,
          blockTimestamp
        };
      } else {
        return {
          type: 'Swap' as const,
          account: tx.Swap.account,
          inToken: tx.Swap.in_token,
          outToken: tx.Swap.out_token,
          amount: tx.Swap.amount,
          blockId,
          blockTimestamp
        };
      }
    });
  }

  private indexTransaction(tx: IndexedTransaction): void {
    // Index by account
    if (tx.type === 'Send') {
      this.pushToMapArray(this.txsByAccount, tx.from, tx);
      if (tx.to !== tx.from) {
        this.pushToMapArray(this.txsByAccount, tx.to, tx);
      }
      this.pushToMapArray(this.txsByToken, tx.token, tx);
      this.volumeByToken.set(tx.token, (this.volumeByToken.get(tx.token) || 0) + tx.amount);
    } else {
      this.pushToMapArray(this.txsByAccount, tx.account, tx);
      this.pushToMapArray(this.txsByToken, tx.inToken, tx);
      this.pushToMapArray(this.txsByToken, tx.outToken, tx);
      this.volumeByToken.set(tx.inToken, (this.volumeByToken.get(tx.inToken) || 0) + tx.amount);
    }
  }

  private updateBalances(tx: IndexedTransaction): void {
    if (tx.type === 'Send') {
      this.adjustBalance(tx.from, tx.token, -tx.amount);
      this.adjustBalance(tx.to, tx.token, tx.amount);
    } else {
      // For swaps, we only know the input amount from the tx data
      this.adjustBalance(tx.account, tx.inToken, -tx.amount);
      // Note: outToken amount depends on AMM state, not stored in tx
    }
  }

  private adjustBalance(accountId: number, token: string, delta: number): void {
    let balances = this.accountBalances.get(accountId);
    if (!balances) {
      balances = new Map<string, number>();
      this.accountBalances.set(accountId, balances);
    }
    const current = balances.get(token) || 0;
    balances.set(token, current + delta);
  }

  private pushToMapArray<K, V>(map: Map<K, V[]>, key: K, value: V): void {
    let arr = map.get(key);
    if (!arr) {
      arr = [];
      map.set(key, arr);
    }
    arr.push(value);
  }

  // --- Query methods ---

  getBlock(id: number): IndexedBlock | undefined {
    return this.blockById.get(id);
  }

  getBlocks(limit: number = 20, offset: number = 0): IndexedBlock[] {
    const allIds = Array.from(this.blockById.keys()).sort((a, b) => b - a);
    const sliced = allIds.slice(offset, offset + limit);
    return sliced.map(id => this.blockById.get(id)!);
  }

  getTransactionsByAccount(accountId: number): IndexedTransaction[] {
    return this.txsByAccount.get(accountId) || [];
  }

  getTransactionsByToken(token: string): IndexedTransaction[] {
    return this.txsByToken.get(token) || [];
  }

  getTransactions(filters: {
    account?: number;
    token?: string;
    type?: 'Send' | 'Swap';
    fromBlock?: number;
    toBlock?: number;
    limit?: number;
  } = {}): IndexedTransaction[] {
    let results: IndexedTransaction[];

    // Pick the most selective index
    if (filters.account !== undefined) {
      results = this.getTransactionsByAccount(filters.account);
    } else if (filters.token) {
      results = this.getTransactionsByToken(filters.token);
    } else {
      // Fallback: collect all txs from all blocks
      results = [];
      for (const txs of this.txsByBlock.values()) {
        results.push(...txs);
      }
    }

    // Apply remaining filters
    if (filters.type) {
      results = results.filter(tx => tx.type === filters.type);
    }
    if (filters.fromBlock !== undefined) {
      results = results.filter(tx => tx.blockId >= filters.fromBlock!);
    }
    if (filters.toBlock !== undefined) {
      results = results.filter(tx => tx.blockId <= filters.toBlock!);
    }
    if (filters.account !== undefined && filters.token) {
      results = results.filter(tx => {
        if (tx.type === 'Send') return tx.token === filters.token;
        return tx.inToken === filters.token || tx.outToken === filters.token;
      });
    }

    const limit = filters.limit || 50;
    return results.slice(0, limit);
  }

  getAccountBalance(accountId: number): Record<string, number> | undefined {
    const balances = this.accountBalances.get(accountId);
    if (!balances) return undefined;
    return Object.fromEntries(balances);
  }

  getAllBalances(): Record<number, Record<string, number>> {
    const result: Record<number, Record<string, number>> = {};
    for (const [accountId, balances] of this.accountBalances) {
      result[accountId] = Object.fromEntries(balances);
    }
    return result;
  }

  getStats(): {
    totalBlocks: number;
    totalTransactions: number;
    lastIndexedBlockId: number;
    volumeByToken: Record<string, number>;
  } {
    return {
      totalBlocks: this.blockById.size,
      totalTransactions: this._totalTransactions,
      lastIndexedBlockId: this._lastIndexedBlockId,
      volumeByToken: Object.fromEntries(this.volumeByToken)
    };
  }

  getLastIndexedBlockId(): number {
    return this._lastIndexedBlockId;
  }
}
