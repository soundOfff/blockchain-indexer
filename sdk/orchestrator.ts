import 'dotenv/config';
import { BotEngine } from './bots/bot-engine';
import { OrchestratorConfig } from './bots/types';

const AVAILABLE_TOKENS = ['USDC', 'USDT', 'ETH', 'BTC', 'NEX', 'DOGE', 'HYPE'];

function parseArgs(): OrchestratorConfig {
  const args = process.argv.slice(2);
  const config: OrchestratorConfig = {
    botsPerWave: 10,
    waveDuration: 5,
    totalWaves: 3,
    pauseBetweenWaves: 2,
    minAmount: 1,
    maxAmount: 100,
    minDelay: 300,
    maxDelay: 1500,
    tokens: AVAILABLE_TOKENS
  };

  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    const value = args[i + 1];

    switch (arg) {
      case '--waves':
        config.totalWaves = parseInt(value);
        i++;
        break;
      case '--bots-per-wave':
        config.botsPerWave = parseInt(value);
        i++;
        break;
      case '--wave-duration':
        config.waveDuration = parseInt(value);
        i++;
        break;
      case '--pause':
        config.pauseBetweenWaves = parseInt(value);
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
🤖 Bot Orchestrator — Wave-based blockchain stress testing

Usage: npx tsx orchestrator.ts [options]

Options:
  --waves <n>            Number of waves to run (default: 3)
  --bots-per-wave <n>    Bots per wave (default: 10)
  --wave-duration <sec>  Duration of each wave in seconds (default: 5)
  --pause <sec>          Pause between waves in seconds (default: 2)
  --min-amount <n>       Minimum transaction amount (default: 1)
  --max-amount <n>       Maximum transaction amount (default: 100)
  --min-delay <ms>       Minimum delay between bot actions (default: 300)
  --max-delay <ms>       Maximum delay between bot actions (default: 1500)
  --tokens <list>        Comma-separated token list (default: all)
  --help                 Show this help message

Examples:
  npx tsx orchestrator.ts --waves 5
  npx tsx orchestrator.ts --waves 3 --bots-per-wave 10 --wave-duration 5 --pause 2
  npx tsx orchestrator.ts --waves 10 --bots-per-wave 20 --wave-duration 10
  `);
}

function sleep(ms: number): Promise<void> {
  return new Promise(r => setTimeout(r, ms));
}

interface WaveResult {
  wave: number;
  totalTransactions: number;
  totalSuccess: number;
  totalFailures: number;
  totalSwaps: number;
  totalRateChecks: number;
  totalAmount: number;
}

async function runWave(waveNum: number, config: OrchestratorConfig): Promise<WaveResult> {
  console.log(`\n${'═'.repeat(65)}`);
  console.log(`  WAVE ${waveNum}/${config.totalWaves} — Spawning ${config.botsPerWave} bots for ${config.waveDuration}s`);
  console.log(`${'═'.repeat(65)}\n`);

  const engine = new BotEngine({
    numBots: config.botsPerWave,
    minAmount: config.minAmount,
    maxAmount: config.maxAmount,
    minDelay: config.minDelay,
    maxDelay: config.maxDelay,
    duration: config.waveDuration,
    continuous: false,
    tokens: config.tokens
  });

  await engine.initialize();

  // Start bots and wait for wave duration + grace period
  const startPromise = engine.startAll();

  await sleep(config.waveDuration * 1000);
  engine.stopAll();

  // Give bots a moment to finish in-flight transactions
  await sleep(500);

  const allStats = engine.getAggregateStats();
  const totals = engine.getTotalStats();

  const result: WaveResult = {
    wave: waveNum,
    totalTransactions: totals.totalTransactions,
    totalSuccess: totals.totalSuccess,
    totalFailures: totals.totalFailures,
    totalSwaps: allStats.reduce((sum, s) => sum + s.swapCount, 0),
    totalRateChecks: allStats.reduce((sum, s) => sum + s.rateCheckCount, 0),
    totalAmount: totals.totalAmount
  };

  console.log(`\n${'─'.repeat(65)}`);
  console.log(`  Wave ${waveNum} complete: ${result.totalTransactions} txs | ${result.totalSuccess} sends | ${result.totalSwaps} swaps | ${result.totalRateChecks} rate checks | ${result.totalFailures} failures`);
  console.log(`${'─'.repeat(65)}`);

  return result;
}

function displayFinalReport(results: WaveResult[], config: OrchestratorConfig): void {
  const totalTxs = results.reduce((s, r) => s + r.totalTransactions, 0);
  const totalSuccess = results.reduce((s, r) => s + r.totalSuccess, 0);
  const totalSwaps = results.reduce((s, r) => s + r.totalSwaps, 0);
  const totalRateChecks = results.reduce((s, r) => s + r.totalRateChecks, 0);
  const totalFailures = results.reduce((s, r) => s + r.totalFailures, 0);
  const totalAmount = results.reduce((s, r) => s + r.totalAmount, 0);

  console.log(`\n\n${'═'.repeat(65)}`);
  console.log(`                       FINAL REPORT`);
  console.log(`${'═'.repeat(65)}\n`);

  console.log(`  Waves completed:    ${results.length}/${config.totalWaves}`);
  console.log(`  Bots per wave:      ${config.botsPerWave}`);
  console.log(`  Wave duration:      ${config.waveDuration}s\n`);

  console.log(`  Total transactions: ${totalTxs}`);
  console.log(`  Sends:              ${totalSuccess}`);
  console.log(`  Swaps:              ${totalSwaps}`);
  console.log(`  Rate checks:        ${totalRateChecks}`);
  console.log(`  Failures:           ${totalFailures}`);
  console.log(`  Total amount moved: ${totalAmount}`);

  const successRate = totalTxs > 0
    ? (((totalTxs - totalFailures) / totalTxs) * 100).toFixed(1)
    : '0.0';
  console.log(`  Success rate:       ${successRate}%`);

  console.log(`\n  Per-wave breakdown:`);
  results.forEach(r => {
    console.log(`    Wave ${r.wave}: ${r.totalTransactions} txs (${r.totalSuccess} sends, ${r.totalSwaps} swaps, ${r.totalRateChecks} checks, ${r.totalFailures} fails)`);
  });

  console.log(`\n✨ Orchestrator finished!\n`);
}

async function main() {
  const config = parseArgs();

  console.log('\n🤖 Bot Orchestrator Starting...\n');
  console.log('Configuration:');
  console.log(`  Waves:          ${config.totalWaves}`);
  console.log(`  Bots per wave:  ${config.botsPerWave}`);
  console.log(`  Wave duration:  ${config.waveDuration}s`);
  console.log(`  Pause between:  ${config.pauseBetweenWaves}s`);
  console.log(`  Amount range:   ${config.minAmount} - ${config.maxAmount}`);
  console.log(`  Delay range:    ${config.minDelay}ms - ${config.maxDelay}ms`);
  console.log(`  Tokens:         ${config.tokens.join(', ')}`);
  console.log(`  Blockchain:     ${process.env.BLOCKCHAIN_URL || 'http://127.0.0.1:3000'}`);

  // Hard timeout to guarantee exit
  const maxRuntime = (config.totalWaves * (config.waveDuration + config.pauseBetweenWaves) + 10) * 1000;
  const hardTimeout = setTimeout(() => {
    console.log('\n⏰ Hard timeout reached, forcing exit...');
    process.exit(1);
  }, maxRuntime);

  const results: WaveResult[] = [];
  let interrupted = false;

  process.on('SIGINT', () => {
    console.log('\n\n🛑 Interrupted! Finishing current wave...');
    interrupted = true;
  });

  for (let wave = 1; wave <= config.totalWaves; wave++) {
    if (interrupted) break;

    const result = await runWave(wave, config);
    results.push(result);

    if (wave < config.totalWaves && !interrupted) {
      console.log(`\n⏳ Pausing ${config.pauseBetweenWaves}s before next wave...\n`);
      await sleep(config.pauseBetweenWaves * 1000);
    }
  }

  clearTimeout(hardTimeout);
  displayFinalReport(results, config);
  process.exit(0);
}

main().catch(error => {
  console.error('❌ Fatal error:', error);
  process.exit(1);
});
