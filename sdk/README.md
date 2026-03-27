# Blockchain SDK

TypeScript SDK with REST API for interacting with the blockchain service.

## Quick Start

```bash
# Start blockchain + SDK server (with nodemon auto-reload)
./run.sh

# Stop everything
./stop.sh
```

The SDK server runs on **http://localhost:3001** with auto-reload via nodemon.

---

## API Endpoints

### Health Check
```bash
GET /health
```

### Send Tokens
```bash
POST /send
Content-Type: application/json

{
  "from": 0,
  "to": 1,
  "amount": 100,
  "token": "NEX"
}
```

### Swap Tokens
```bash
POST /swap
Content-Type: application/json

{
  "account": 2,
  "inToken": "USDC",
  "outToken": "ETH",
  "amount": 50
}
```

### Get Blocks
```bash
GET /blocks?n=10
```

### Get Exchange Rate
```bash
GET /rate?inToken=USDC&outToken=ETH&amount=100
```

---

## Examples

```bash
# Health check
curl http://localhost:3001/health

# Send tokens
curl -X POST http://localhost:3001/send \
  -H "Content-Type: application/json" \
  -d '{"from":0,"to":1,"amount":100,"token":"NEX"}'

# Get rate
curl "http://localhost:3001/rate?inToken=USDC&outToken=ETH&amount=100"

# Get blocks
curl "http://localhost:3001/blocks?n=5"
```

---

## Environment Variables

`.env`:
```bash
BLOCKCHAIN_URL=http://127.0.0.1:3000
SDK_PORT=3001
```

---

## Scripts

- `npm run dev` - Start server with nodemon (auto-reload)
- `npm start` - Start server (production)
- `npm test` - Run test client
- `./run.sh` - Start blockchain + SDK server
- `./stop.sh` - Stop all services

---

## Features

✅ **Auto-reload** - Nodemon restarts on file changes
✅ **REST API** - HTTP endpoints for all blockchain operations
✅ **Environment config** - Configurable via .env
✅ **Health checks** - Monitor service status
✅ **TypeScript** - Type-safe SDK

---

## Development

Edit `server.ts` or `blockchain-client.ts` and nodemon will automatically restart the server.

---

## Requirements

- Node.js 20+
- Rust (for blockchain service)
