#!/bin/bash
set -e
cd "$(dirname "$0")/.."

echo "🚀 Starting blockchain..."

# Check if already running
if curl -s http://localhost:3000/blocks?n=1 > /dev/null 2>&1; then
    echo "✅ Blockchain already running"
else
    # Build first if needed
    cd services
    if [ ! -f "target/release/services" ]; then
        echo "🔨 Building blockchain (first time, ~2 minutes)..."
        cargo build --release
    fi

    echo "🦀 Starting blockchain..."
    cargo run --release -- --start-chain --num-accounts 20 > blockchain.log 2>&1 &
    BLOCKCHAIN_PID=$!
    echo "   PID: $BLOCKCHAIN_PID"
    echo $BLOCKCHAIN_PID > blockchain.pid
    cd ..

    echo "⏳ Waiting for blockchain..."
    for i in {1..60}; do
        if curl -s http://localhost:3000/blocks?n=1 > /dev/null 2>&1; then
            echo "✅ Blockchain ready!"
            break
        fi
        if [ $i -eq 60 ]; then
            echo "❌ Failed to start. Check services/blockchain.log"
            tail -20 services/blockchain.log
            exit 1
        fi
        sleep 1
    done
fi

cd sdk
echo "📦 Installing Node.js dependencies..."
[ ! -d "node_modules" ] && npm install

echo ""
echo "▶️  Starting SDK server with nodemon..."
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
npm run dev
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
