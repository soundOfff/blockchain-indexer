import { getBlocks } from '../blockchain-client';
import { IndexerStore } from './store';

export class BlockPoller {
  private store: IndexerStore;
  private intervalId: NodeJS.Timeout | null = null;
  private isPolling: boolean = false;
  private pollIntervalMs: number;
  private batchSize: number;

  constructor(store: IndexerStore, pollIntervalMs: number = 1000, batchSize: number = 50) {
    this.store = store;
    this.pollIntervalMs = pollIntervalMs;
    this.batchSize = batchSize;
  }

  start(): void {
    if (this.intervalId) return;

    console.log(`[Poller] Starting (interval: ${this.pollIntervalMs}ms, batch: ${this.batchSize})`);

    // Poll immediately, then on interval
    this.poll();
    this.intervalId = setInterval(() => this.poll(), this.pollIntervalMs);
  }

  stop(): void {
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }
    console.log('[Poller] Stopped');
  }

  private async poll(): Promise<void> {
    if (this.isPolling) return;
    this.isPolling = true;

    try {
      const blocks = await getBlocks(this.batchSize);

      // Blocks come in reverse chronological order — reverse to process oldest first
      const sorted = [...blocks].reverse();

      const lastId = this.store.getLastIndexedBlockId();
      let newBlockCount = 0;
      let newTxCount = 0;

      for (const block of sorted) {
        if (block.id > lastId) {
          this.store.addBlock(block);
          newBlockCount++;
          newTxCount += block.transactions.length;
        }
      }

      if (newBlockCount > 0) {
        console.log(`[Poller] Indexed ${newBlockCount} new blocks (${newTxCount} txs) | Head: ${this.store.getLastIndexedBlockId()}`);
      }

    } catch (error) {
      const msg = error instanceof Error ? error.message : String(error);
      console.log(`[Poller] Error: ${msg}`);
    }

    this.isPolling = false;
  }
}
