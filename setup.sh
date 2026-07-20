#!/bin/bash
# TUNCAR.TN Setup Script
# Run this in your project root after creating the files

echo "🔧 Setting up TUNCAR.TN..."

# Install dependencies
echo "📦 Installing dependencies..."
npm install uuid framer-motion
npm install -D @types/uuid

# Check if vite is installed
if ! command -v vite &> /dev/null; then
    echo "⚠️  Vite not found. Make sure you have a Vite + React project set up."
    echo "   Run: npm create vite@latest tuncar -- --template react-ts"
fi

echo "✅ Dependencies installed!"
echo ""
echo "📁 Next steps:"
echo "   1. Copy all src/ files to your project"
echo "   2. Ensure src/data/vehicles.json exists"
echo "   3. Run: npm run dev"
echo ""
echo "🚀 TUNCAR.TN ready to launch!"
