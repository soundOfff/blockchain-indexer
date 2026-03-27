import 'dotenv/config';
import { BotEngine } from './bots/bot-engine';
import { EngineConfig } from './bots/types';

const AVAILABLE_TOKENS = ['USDC', 'USDT', 'ETH', 'BTC', 'NEX', 'DOGE', 'HYPE'];

function parseArgs(): EngineConfig {
  const args = process.argv.slice(2);
  const config: EngineConfig = {
    numBots: 20,
    minAmount: 1,
    maxAmount: 100,
    minDelay: 500,
    maxDelay: 3000,
    continuous: true,
    tokens: AVAILABLE_TOKENS
  };

  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    const value = args[i + 1];

    switch (arg) {
      case '--accounts':
        config.numBots = parseInt(value);
        i++;
        break;
      case '--min-amount':
        config.minAmount = parseFloat(value);
        i++;
        break;
      case '--max-amount':
        config.maxAmount = parseFloat(value);
        i++;
        break;
      case '--min-delay':
        config.minDelay = parseInt(value);
        i++;
        break;
      case '--max-delay':
        config.maxDelay = parseInt(value);
        i++;
        break;
      case '--duration':
        config.duration = parseInt(value);
        config.continuous = false;
        i++;
        break;
      case '--tokens':
        config.tokens = value.split(',');
        i++;
        break;
      case '--help':
        printHelp();
        process.exit(0);
    }
  }

  return config;
}

function printHelp(): void {
  console.log(`
🤖 Random Bot Swarm for Blockchain Testing

Usage: tsx run-bots.ts [options]

Options:
  --accounts <n>        Number of bot accounts (default: 20)
  --min-amount <n>      Minimum transaction amount (default: 1)
  --max-amount <n>      Maximum transaction amount (default: 100)
  --min-delay <ms>      Minimum delay between transactions (default: 500)
  --max-delay <ms>      Maximum delay between transactions (default: 3000)
  --duration <sec>      Run for N seconds (default: continuous)
  --tokens <list>       Comma-separated token list (default: all)
  --help                Show this help message

Examples:
  tsx run-bots.ts
  tsx run-bots.ts --accounts 10 --duration 60
  tsx run-bots.ts --min-amount 1 --max-amount 10 --min-delay 2000 --max-delay 5000
  tsx run-bots.ts --tokens USDC,USDT,ETH
  `);
}

function formatUptime(ms: number): string {
  const seconds = Math.floor(ms / 1000);
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = seconds % 60;

  if (minutes > 0) {
    return `${minutes}m ${remainingSeconds}s`;
  }
  return `${seconds}s`;
}

function displayStats(engine: BotEngine, clear: boolean = false): void {
  if (clear) {
    console.clear();
  }

  const stats = engine.getAggregateStats();
  const totals = engine.getTotalStats();

  console.log('\n┌────────────────────────────────────────────────────────────────┐');
  console.log('│            RANDOM BOT SWARM - LIVE STATS                       │');
  console.log('├──────┬────────┬─────────┬──────────┬──────────┬───────────────┤');
  console.log('│ Bot  │ Txs    │ Success │ Failed   │ Amount   │ Uptime        │');
  console.log('├──────┼────────┼─────────┼──────────┼──────────┼───────────────┤');

  stats.forEach(stat => {
    const botId = String(stat.accountId).padStart(2, '0');
    const txs = String(stat.transactionsSent).padStart(6);
    const success = String(stat.successCount).padStart(7);
    const failed = String(stat.failureCount).padStart(8);
    const amount = String(stat.totalAmountSent).padStart(8);
    const uptime = formatUptime(stat.uptime).padStart(13);

    console.log(`│  ${botId}  │ ${txs} │ ${success} │ ${failed} │ ${amount} │ ${uptime} │`);
  });

  console.log('├──────┼────────┼─────────┼──────────┼──────────┼───────────────┤');
  const totalTxs = String(totals.totalTransactions).padStart(6);
  const totalSuccess = String(totals.totalSuccess).padStart(7);
  const totalFailed = String(totals.totalFailures).padStart(8);
  const totalAmount = String(totals.totalAmount).padStart(8);
  console.log(`│ TOTAL│ ${totalTxs} │ ${totalSuccess} │ ${totalFailed} │ ${totalAmount} │               │`);
  console.log('└──────┴────────┴─────────┴──────────┴──────────┴───────────────┘');

  const successRate = totals.totalTransactions > 0
    ? ((totals.totalSuccess / totals.totalTransactions) * 100).toFixed(1)
    : '0.0';
  console.log(`\n📊 Success Rate: ${successRate}%`);
  console.log('Press Ctrl+C to stop...\n');
}

function displayFinalSummary(engine: BotEngine): void {
  console.log('\n\n═══════════════════════════════════════════════════════════════');
  console.log('                     FINAL SUMMARY');
  console.log('═══════════════════════════════════════════════════════════════\n');

  const totals = engine.getTotalStats();
  const stats = engine.getAggregateStats();

  console.log(`Total Transactions:   ${totals.totalTransactions}`);
  console.log(`Successful:           ${totals.totalSuccess}`);
  console.log(`Failed:               ${totals.totalFailures}`);
  console.log(`Total Amount Sent:    ${totals.totalAmount}`);

  const successRate = totals.totalTransactions > 0
    ? ((totals.totalSuccess / totals.totalTransactions) * 100).toFixed(1)
    : '0.0';
  console.log(`Success Rate:         ${successRate}%`);

  const tokenCounts: Record<string, number> = {};
  stats.forEach(stat => {
    Object.entries(stat.tokenDistribution).forEach(([token, count]) => {
      tokenCounts[token] = (tokenCounts[token] || 0) + count;
    });
  });

  if (Object.keys(tokenCounts).length > 0) {
    console.log('\nToken Distribution:');
    Object.entries(tokenCounts)
      .sort((a, b) => b[1] - a[1])
      .forEach(([token, count]) => {
        console.log(`  ${token.padEnd(6)} ${count} transactions`);
      });
  }

  console.log('\n✨ Bots shut down successfully!\n');
}

async function main() {
  const config = parseArgs();

  console.log('\n🤖 Random Bot Swarm Starting...\n');
  console.log('Configuration:');
  console.log(`  Bots:         ${config.numBots}`);
  console.log(`  Amount Range: ${config.minAmount} - ${config.maxAmount}`);
  console.log(`  Delay Range:  ${config.minDelay}ms - ${config.maxDelay}ms`);
  console.log(`  Tokens:       ${config.tokens.join(', ')}`);
  console.log(`  Duration:     ${config.duration ? config.duration + 's' : 'Continuous'}`);
  console.log(`  Blockchain:   ${process.env.BLOCKCHAIN_URL || 'http://127.0.0.1:3000'}\n`);

  const engine = new BotEngine(config);
  await engine.initialize();

  let statsInterval: NodeJS.Timeout | null = null;

  let cleanupCalled = false;
  let hardTimeoutId: NodeJS.Timeout | null = null;

  const cleanup = () => {
    if (cleanupCalled) return;
    cleanupCalled = true;

    console.log('\n\n🛑 Shutting down bots...');
    engine.stopAll();

    if (statsInterval) {
      clearInterval(statsInterval);
    }

    if (hardTimeoutId) {
      clearTimeout(hardTimeoutId);
    }

    setTimeout(() => {
      displayFinalSummary(engine);
      process.exit(0);
    }, 1000);
  };

  process.on('SIGINT', cleanup);
  process.on('SIGTERM', cleanup);

  // Add hard timeout if duration is specified
  if (config.duration) {
    const maxTimeout = (config.duration + 3) * 1000; // Add 3 seconds grace period
    hardTimeoutId = setTimeout(() => {
      console.log('\n⏰ Maximum time limit reached, forcing exit...');
      cleanup();
    }, maxTimeout);
  }

  console.log('🚀 Starting all bots...');
  console.log('📝 Transaction logs will appear below...\n');
  await new Promise(r => setTimeout(r, 1000));

  statsInterval = setInterval(() => {
    if (engine.isEngineRunning()) {
      displayStats(engine);
    }
  }, 10000);

  displayStats(engine);

  await engine.startAll();

  if (config.duration) {
    cleanup();
  }
}

main().catch(error => {
  console.error('❌ Fatal error:', error);
  process.exit(1);
});
