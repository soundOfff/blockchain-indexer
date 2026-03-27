import express, { Request, Response } from 'express';
import { IndexerStore } from './store';

export function createServer(store: IndexerStore, port: number = 4000): express.Application {
  const app = express();
  app.use(express.json());

  const asyncHandler = (fn: (req: Request, res: Response) => Promise<void>) =>
    async (req: Request, res: Response) => {
      try {
        await fn(req, res);
      } catch (error) {
        res.status(500).json({
          error: error instanceof Error ? error.message : 'Unknown error'
        });
      }
    };

  // Health / status
  app.get('/status', asyncHandler(async (_req, res) => {
    const stats = store.getStats();
    res.json({
      status: 'running',
      lastIndexedBlockId: stats.lastIndexedBlockId,
      totalBlocks: stats.totalBlocks,
      totalTransactions: stats.totalTransactions
    });
  }));

  // List blocks (newest first)
  app.get('/blocks', asyncHandler(async (req, res) => {
    const limit = parseInt(req.query.limit as string) || 20;
    const offset = parseInt(req.query.offset as string) || 0;
    const blocks = store.getBlocks(limit, offset);
    res.json({ blocks, count: blocks.length, limit, offset });
  }));

  // Single block by ID
  app.get('/blocks/:id', asyncHandler(async (req, res) => {
    const id = parseInt(req.params.id);
    const block = store.getBlock(id);
    if (!block) {
      res.status(404).json({ error: `Block ${id} not found` });
      return;
    }
    res.json(block);
  }));

  // Query transactions with filters
  app.get('/transactions', asyncHandler(async (req, res) => {
    const filters: any = {};
    if (req.query.account !== undefined) filters.account = parseInt(req.query.account as string);
    if (req.query.token) filters.token = req.query.token as string;
    if (req.query.type) filters.type = req.query.type as string;
    if (req.query.fromBlock !== undefined) filters.fromBlock = parseInt(req.query.fromBlock as string);
    if (req.query.toBlock !== undefined) filters.toBlock = parseInt(req.query.toBlock as string);
    if (req.query.limit) filters.limit = parseInt(req.query.limit as string);

    const transactions = store.getTransactions(filters);
    res.json({ transactions, count: transactions.length });
  }));

  // Transactions for a specific account
  app.get('/accounts/:id/transactions', asyncHandler(async (req, res) => {
    const accountId = parseInt(req.params.id);
    const transactions = store.getTransactionsByAccount(accountId);
    const limit = parseInt(req.query.limit as string) || 50;
    res.json({ accountId, transactions: transactions.slice(0, limit), count: transactions.length });
  }));

  // Balance for a specific account
  app.get('/accounts/:id/balance', asyncHandler(async (req, res) => {
    const accountId = parseInt(req.params.id);
    const balance = store.getAccountBalance(accountId);
    if (!balance) {
      res.status(404).json({ error: `Account ${accountId} not found` });
      return;
    }
    res.json({ accountId, balances: balance });
  }));

  // All account balances
  app.get('/accounts', asyncHandler(async (_req, res) => {
    const balances = store.getAllBalances();
    res.json({ accounts: balances });
  }));

  // Aggregate stats
  app.get('/stats', asyncHandler(async (_req, res) => {
    res.json(store.getStats());
  }));

  app.listen(port, () => {
    console.log(`[Server] Indexer API running on http://localhost:${port}`);
  });

  return app;
}
