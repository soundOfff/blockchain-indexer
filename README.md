# Blockchain Indexer

A high-performance TypeScript blockchain indexer with REST API for querying blocks, transactions, and account balances.

## Features

- **Real-time Block Indexing** - Automatically polls and indexes new blocks from the blockchain
- **Transaction Tracking** - Indexes Send and Swap transactions with full filtering capabilities
- **Balance Management** - Tracks account balances across multiple tokens
- **REST API** - Query blocks, transactions, and balances via HTTP endpoints
- **Bot Simulation** - Automated trading bots for testing and simulation

## Quick Start

```bash
# Install dependencies
cd sdk
npm install

# Start the blockchain service (requires Rust)
cd ../services
cargo run -- --start-chain --num-accounts 20

# In a new terminal, start the indexer
cd sdk/indexer
npm run dev
```

The indexer API runs on **http://localhost:4000**

## Architecture

```
├── services/          # Rust blockchain service
├── sdk/
│   ├── indexer/      # Blockchain indexer with REST API
│   │   ├── index.ts  # Main indexer entry point
│   │   ├── poller.ts # Block polling logic
│   │   ├── store.ts  # In-memory data store with indexes
│   │   └── server.ts # Express REST API
│   ├── bots/         # Trading bot simulation
│   └── blockchain-client.ts  # Blockchain API client
```

## Indexer API Endpoints

### Status
```bash
GET /status
# Returns: indexer status, last block, total blocks/transactions
```

### Blocks
```bash
GET /blocks?limit=20&offset=0
GET /blocks/:id
```

### Transactions
```bash
GET /transactions?account=0&token=USDC&type=Send&fromBlock=100&toBlock=200&limit=50
GET /accounts/:id/transactions?limit=50
```

### Balances
```bash
GET /accounts/:id/balance
GET /accounts
```

### Stats
```bash
GET /stats
# Returns: total blocks, transactions, volume by token
```

## Environment Variables

Create a `.env` file in the `sdk` directory:

```bash
BLOCKCHAIN_URL=http://127.0.0.1:3000
INDEXER_PORT=4000
SDK_PORT=3001
```

## Supported Tokens

- USDC
- USDT
- ETH
- BTC
- NEX (native)
- DOGE
- HYPE

## Development

```bash
# Run indexer with auto-reload
cd sdk/indexer
npm run dev

# Run SDK server
cd sdk
npm run dev

# Run trading bots
cd sdk
npm run bots
```

## Requirements

- Node.js 20+
- Rust 1.70+ (for blockchain service)
- npm or yarn

## License

MIT
