import 'dotenv/config';
import axios from 'axios';

const API_URL = `http://localhost:${process.env.SDK_PORT || '8080'}`;

async function testAPI() {
  console.log('🧪 Testing Blockchain SDK API\n');

  try {
    // 1. Health Check
    console.log('1️⃣  Health Check');
    const health = await axios.get(`${API_URL}/health`);
    console.log('✅', health.data);
    console.log('');

    // 2. Get Rate
    console.log('2️⃣  Get Exchange Rate');
    const rate = await axios.get(`${API_URL}/rate`, {
      params: { inToken: 'USDC', outToken: 'ETH', amount: 100 }
    });
    console.log('✅', rate.data);
    console.log('');

    // 3. Send Transaction
    console.log('3️⃣  Send Transaction');
    const send = await axios.post(`${API_URL}/send`, {
      from: 0,
      to: 1,
      amount: 100,
      token: 'NEX'
    });
    console.log('✅', send.data);
    await new Promise(r => setTimeout(r, 1500));

    // 4. Swap
    console.log('4️⃣  Swap Transaction');
    const swap = await axios.post(`${API_URL}/swap`, {
      account: 2,
      inToken: 'USDC',
      outToken: 'ETH',
      amount: 50
    });
    console.log('✅', swap.data);
    await new Promise(r => setTimeout(r, 1500));

    // 5. Get Blocks
    console.log('5️⃣  Get Recent Blocks');
    const blocks = await axios.get(`${API_URL}/blocks`, {
      params: { n: 3 }
    });
    console.log('✅', `Got ${blocks.data.blocks.length} blocks`);
    blocks.data.blocks.forEach((block: any) => {
      console.log(`   Block ${block.id}: ${block.transactions.length} tx`);
    });

    console.log('\n✨ All tests passed!');
  } catch (error) {
    if (axios.isAxiosError(error)) {
      console.error('❌ API Error:', error.response?.data || error.message);
    } else {
      console.error('❌ Error:', error);
    }
    process.exit(1);
  }
}

testAPI();
