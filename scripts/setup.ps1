# MDWR Setup Script for Windows PowerShell
# This script sets up the complete MDWR development environment

Write-Host "MDWR Setup Script" -ForegroundColor Green
Write-Host "==================" -ForegroundColor Green

# Check prerequisites
Write-Host "Checking prerequisites..." -ForegroundColor Yellow

if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
    Write-Host "Error: Node.js is not installed" -ForegroundColor Red
    exit 1
}

if (-not (Get-Command python -ErrorAction SilentlyContinue)) {
    Write-Host "Error: Python is not installed" -ForegroundColor Red
    exit 1
}

if (-not (Get-Command docker -ErrorAction SilentlyContinue)) {
    Write-Host "Error: Docker is not installed" -ForegroundColor Red
    exit 1
}

Write-Host "Prerequisites check passed" -ForegroundColor Green

# Start Redis
Write-Host "Starting Redis..." -ForegroundColor Yellow
docker-compose up -d redis

# Wait for Redis to be ready
Write-Host "Waiting for Redis to be ready..." -ForegroundColor Yellow
Start-Sleep -Seconds 5

# Test Redis connection
$redisTest = docker exec mdwr-redis redis-cli ping
if ($redisTest -match "PONG") {
    Write-Host "Redis is ready" -ForegroundColor Green
} else {
    Write-Host "Error: Redis is not responding" -ForegroundColor Red
    exit 1
}

# Setup TypeScript SDK
Write-Host "Setting up TypeScript SDK..." -ForegroundColor Yellow
Set-Location packages\mdwr-sdk
npm install
npm run build
Set-Location ..\..

# Setup Python SDK
Write-Host "Setting up Python SDK..." -ForegroundColor Yellow
Set-Location packages\mdwr
pip install -e .
Set-Location ..\..

# Create .env if it doesn't exist
if (-not (Test-Path .env)) {
    Write-Host "Creating .env file..." -ForegroundColor Yellow
    Copy-Item .env.example .env
    Write-Host ".env file created. Please update with your configuration." -ForegroundColor Yellow
}

Write-Host ""
Write-Host "Setup complete!" -ForegroundColor Green
Write-Host ""
Write-Host "Next steps:" -ForegroundColor Cyan
Write-Host "1. Update .env file with your configuration"
Write-Host "2. Start Motia: motia dev"
Write-Host "3. Initialize MDWR: npx mdwr init"
Write-Host "4. Deploy workflows: npx ts-node deploy.ts"

