import 'dotenv/config';
import { IndexerStore } from './store';
import { BlockPoller } from './poller';
import { createServer } from './server';

const INDEXER_PORT = parseInt(process.env.INDEXER_PORT || '4000');

async function main() {
  console.log('\n📊 Blockchain Indexer Starting...\n');
  console.log(`  Blockchain: ${process.env.BLOCKCHAIN_URL || 'http://127.0.0.1:3000'}`);
  console.log(`  API Port:   ${INDEXER_PORT}\n`);

  const store = new IndexerStore();
  const poller = new BlockPoller(store, 1000, 50);
  createServer(store, INDEXER_PORT);
  poller.start();

  process.on('SIGINT', () => {
    console.log('\n🛑 Shutting down indexer...');
    poller.stop();
    const stats = store.getStats();
    console.log(`\n  Final stats: ${stats.totalBlocks} blocks, ${stats.totalTransactions} transactions indexed\n`);
    process.exit(0);
  });

  console.log('\n✅ Indexer running. Press Ctrl+C to stop.\n');
}

main().catch(error => {
  console.error('❌ Fatal error:', error);
  process.exit(1);
});
