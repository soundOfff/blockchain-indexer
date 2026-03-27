import 'dotenv/config';
import express, { Request, Response } from 'express';
import { send, swap, getBlocks, getRate } from './blockchain-client';

const app = express();
const PORT = parseInt(process.env.SDK_PORT || '8080');
const BLOCKCHAIN_URL = process.env.BLOCKCHAIN_URL || 'http://127.0.0.1:3000';

app.use(express.json());

// Error handler wrapper
const asyncHandler = (fn: (req: Request, res: Response) => Promise<void>) =>
  async (req: Request, res: Response) => {
    try {
      await fn(req, res);
    } catch (error) {
      res.status(500).json({
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  };

// Health check
app.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    uptime: process.uptime()
  });
});

// Send transaction
app.post('/send', asyncHandler(async (req, res) => {
  const { from, to, amount, token } = req.body;
  await send(from, to, amount, token);
  res.json({ success: true, message: 'Transaction sent' });
}));

// Swap transaction
app.post('/swap', asyncHandler(async (req, res) => {
  const { account, inToken, outToken, amount } = req.body;
  await swap(account, inToken, outToken, amount);
  res.json({ success: true, message: 'Swap executed' });
}));

// Get blocks
app.get('/blocks', asyncHandler(async (req, res) => {
  const n = parseInt(req.query.n as string) || 10;
  const blocks = await getBlocks(n);
  res.json({ blocks });
}));

// Get rate
app.get('/rate', asyncHandler(async (req, res) => {
  const { inToken, outToken, amount } = req.query;
  const rate = await getRate(
    inToken as string,
    outToken as string,
    parseFloat(amount as string) || 1
  );
  res.json({ rate });
}));

app.listen(PORT, () => {
  console.log('🚀 Blockchain SDK Server');
  console.log(`📡 Listening on: http://localhost:${PORT}`);
  console.log(`🔗 Blockchain: ${BLOCKCHAIN_URL}`);
  console.log('');
  console.log('Endpoints:');
  console.log(`  GET  /health`);
  console.log(`  POST /send`);
  console.log(`  POST /swap`);
  console.log(`  GET  /blocks?n=10`);
  console.log(`  GET  /rate?inToken=USDC&outToken=ETH&amount=100`);
});
