---
layout: ../../layouts/DocsLayout.astro
title: Installation
description: Install and set up MDWR
---

# Installation

## Prerequisites

- Node.js 18+ and npm
- Python 3.9+ and pip
- Docker and Docker Compose

## Step 1: Start Redis

```bash
docker-compose up -d redis
```

Verify Redis is running:

```bash
docker exec mdwr-redis redis-cli ping
# Should return: PONG
```

## Step 2: Setup MDWR SDKs

### TypeScript SDK

```bash
cd packages/mdwr-sdk
npm install
npm run build
cd ../..
```

### Python SDK

```bash
cd packages/mdwr
pip install -e .
cd ../..
```

## Step 3: Initialize MDWR Project

```bash
npx mdwr init
```

This creates:
- `mdwr.config.json` - Configuration
- `workflows/` - Your workflows directory
- `workflows/example.ts` - Example workflow

## Step 4: Start Motia

Navigate to the `motia-atlas` directory:

```bash
cd motia-atlas
npm install
npm run dev
```

Motia Workbench will be available at `http://localhost:3000`.

## Step 5: Verify Installation

Deploy the example workflow:

```bash
npx ts-node scripts/deploy.ts
```

Execute it:

```bash
npx ts-node scripts/execute.ts example
```

## Next Steps

- [Quick Start](/getting-started/quick-start) - Build your first workflow
- [Creating Workflows](/guides/creating-workflows) - Learn how to create workflows
- [Memory Integration](/guides/memory-integration) - Configure memory providers

