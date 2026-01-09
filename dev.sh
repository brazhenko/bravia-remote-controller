#!/bin/bash
# Development mode - без Docker

echo "🚀 Starting Development Mode"
echo "============================"

# Проверка Python
if ! command -v python3 &> /dev/null; then
    echo "❌ Python3 не установлен"
    exit 1
fi

# Проверка Node
if ! command -v npm &> /dev/null; then
    echo "❌ npm не установлен"
    exit 1
fi

echo ""
echo "📦 Installing dependencies..."

# Python deps
if [ ! -d "venv" ]; then
    echo "Creating Python virtual environment..."
    python3 -m venv venv
fi

source venv/bin/activate
pip install -q -r requirements.txt

# Node deps
if [ ! -d "node_modules" ]; then
    echo "Installing Node modules..."
    npm install
fi

echo ""
echo "✅ Dependencies installed!"
echo ""
echo "🎯 Starting services..."
echo ""

# Создаем config.json если нет
if [ ! -f "config.json" ]; then
    echo "Creating config.json from example..."
    cp config.example.json config.json
fi

# Backend в фоне
echo "🐍 Starting Backend (http://localhost:8000)"
PORT=8000 python3 -m uvicorn backend.app:asgi_app --host 0.0.0.0 --port 8000 &
BACKEND_PID=$!

# Ждем 2 секунды
sleep 2

# Frontend в фоне
echo "⚛️  Starting Frontend (http://localhost:5173)"
npm run dev &
FRONTEND_PID=$!

echo ""
echo "✅ Development servers running!"
echo ""
echo "📱 Open: http://localhost:5173"
echo ""
echo "🔧 Backend API: http://localhost:8000/api"
echo "🔥 Hot reload enabled - just save files!"
echo ""
echo "Press Ctrl+C to stop"
echo ""

# Trap для корректного завершения
trap "echo ''; echo '🛑 Stopping...'; kill $BACKEND_PID $FRONTEND_PID 2>/dev/null; exit" INT TERM

# Ждем
wait
