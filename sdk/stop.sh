#!/bin/bash
cd "$(dirname "$0")/.."

echo "🛑 Stopping services..."

# Stop Rust blockchain
if [ -f "services/blockchain.pid" ]; then
    PID=$(cat services/blockchain.pid)
    kill $PID 2>/dev/null && echo "   Stopped blockchain (PID: $PID)"
    rm services/blockchain.pid
fi

# Kill any cargo process running the blockchain
pkill -f "services --start-chain" 2>/dev/null

# Kill SDK server (port 3001)
lsof -ti:3001 2>/dev/null | xargs kill -9 2>/dev/null || true

# Kill blockchain (port 3000)
lsof -ti:3000 2>/dev/null | xargs kill -9 2>/dev/null || true

# Kill nodemon/tsx processes
pkill -f "nodemon.*server.ts" 2>/dev/null || true
pkill -f "tsx.*server.ts" 2>/dev/null || true

echo "✅ Stopped!"
