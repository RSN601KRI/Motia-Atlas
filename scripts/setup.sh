#!/bin/bash

# MDWR Setup Script
# This script sets up the complete MDWR development environment

set -e

echo "MDWR Setup Script"
echo "=================="

# Check prerequisites
echo "Checking prerequisites..."

if ! command -v node &> /dev/null; then
    echo "Error: Node.js is not installed"
    exit 1
fi

if ! command -v python3 &> /dev/null; then
    echo "Error: Python 3 is not installed"
    exit 1
fi

if ! command -v docker &> /dev/null; then
    echo "Error: Docker is not installed"
    exit 1
fi

echo "Prerequisites check passed"

# Start Redis
echo "Starting Redis..."
docker-compose up -d redis

# Wait for Redis to be ready
echo "Waiting for Redis to be ready..."
sleep 5

# Test Redis connection
if docker exec mdwr-redis redis-cli ping | grep -q PONG; then
    echo "Redis is ready"
else
    echo "Error: Redis is not responding"
    exit 1
fi

# Setup TypeScript SDK
echo "Setting up TypeScript SDK..."
cd packages/mdwr-sdk
npm install
npm run build
cd ../..

# Setup Python SDK
echo "Setting up Python SDK..."
cd packages/mdwr
pip install -e .
cd ../..

# Create .env if it doesn't exist
if [ ! -f .env ]; then
    echo "Creating .env file..."
    cp .env.example .env
    echo ".env file created. Please update with your configuration."
fi

echo ""
echo "Setup complete!"
echo ""
echo "Next steps:"
echo "1. Update .env file with your configuration"
echo "2. Start Motia: motia dev"
echo "3. Initialize MDWR: npx mdwr init"
echo "4. Deploy workflows: npx ts-node deploy.ts"

