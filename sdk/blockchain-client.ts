import 'dotenv/config';
import axios from 'axios';

const BASE_URL = process.env.BLOCKCHAIN_URL || 'http://127.0.0.1:3000';

async function send(from: number, to: number, amount: number, token: string) {
  await axios.post(`${BASE_URL}/transaction`, {
    Send: { from, to, amount, token }
  });
}

async function swap(account: number, inToken: string, outToken: string, amount: number) {
  await axios.post(`${BASE_URL}/transaction`, {
    Swap: { account, in_token: inToken, out_token: outToken, amount }
  });
}

async function getBlocks(n: number = 10) {
  const { data } = await axios.get(`${BASE_URL}/blocks`, { params: { n } });
  return data;
}

async function getRate(inToken: string, outToken: string, amount: number = 1) {
  const { data } = await axios.get(`${BASE_URL}/rate`, {
    params: { in: inToken, out: outToken, amount }
  });
  return data.amount_out;
}

// Test runner
async function main() {
  console.log('🚀 Blockchain Client');
  console.log(`📡 URL: ${BASE_URL}\n`);

  await send(0, 1, 100, 'NEX');
  console.log('✅ Sent 100 NEX');
  await new Promise(r => setTimeout(r, 1500));

  const rate = await getRate('USDC', 'ETH', 100);
  console.log(`💱 100 USDC = ${rate.toFixed(2)} ETH\n`);

  await swap(2, 'USDC', 'ETH', 50);
  console.log('✅ Swapped 50 USDC → ETH');
  await new Promise(r => setTimeout(r, 1500));

  const blocks = await getBlocks(3);
  console.log(`\n📦 Last ${blocks.length} blocks:`);
  blocks.forEach((b: any) => {
    console.log(`   Block ${b.id}: ${b.transactions.length} tx`);
  });

  console.log('\n✨ Done!');
}

if (require.main === module) main();

export { send, swap, getBlocks, getRate };
