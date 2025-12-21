# workflow-memory-layer

A Motia project created with the **multi-language** starter template (TypeScript + Python).

## What is Motia?

Motia is an open-source, unified backend framework that eliminates runtime fragmentation by bringing **APIs, background jobs, queueing, streaming, state, workflows, AI agents, observability, scaling, and deployment** into one unified system using a single core primitive, the **Step**.

## Polyglot Architecture

This template demonstrates Motia's polyglot capabilities by combining:

- **TypeScript**: API endpoint (`hello-api.step.ts`) - handles HTTP requests
- **Python**: Event processor (`process_greeting_step.py`) - handles background processing
- **JavaScript**: Logger (`log-greeting.step.js`) - handles workflow completion

This shows how you can use the best language for each task while keeping everything in a single unified system.

## Quick Start

```bash
# Start the development server
npm run dev
# or
yarn dev
# or
pnpm dev
```

This starts the Motia runtime and the **Workbench** - a powerful UI for developing and debugging your workflows. By default, it's available at [`http://localhost:3000`](http://localhost:3000).

```bash
# Test your first endpoint
curl http://localhost:3000/hello
```

## How It Works

1. **TypeScript API Step** receives the HTTP request at `/hello`
2. It emits a `process-greeting` event with the request data
3. **Python Event Step** picks up the event, processes it, and stores the result in state
4. Python emits a `greeting-processed` event
5. **JavaScript Event Step** logs the completed workflow

## Step Types

Every Step has a `type` that defines how it triggers:

| Type | When it runs | Use case |
|------|--------------|----------|
| **`api`** | HTTP request | REST APIs, webhooks |
| **`event`** | Event emitted | Background jobs, workflows |
| **`cron`** | Schedule | Cleanup, reports, reminders |

## Development Commands

```bash
# Start Workbench and development server
npm run dev
# or
yarn dev
# or
pnpm dev

# Start production server (without hot reload)
npm run start
# or
yarn start
# or
pnpm start

# Generate TypeScript types from Step configs
npm run generate-types
# or
yarn generate-types
# or
pnpm generate-types

# Build project for deployment
npm run build
# or
yarn build
# or
pnpm build
```

## Project Structure

```
src/
├── workflows/                   # Complex workflow definitions
│   ├── master-application/     # Complete system workflow (20+ steps)
│   ├── data-pipeline/          # ETL workflow (4 steps)
│   ├── approval/              # Multi-level approval (7 steps)
│   ├── integration/           # API orchestration (5 steps)
│   ├── analytics/              # Analytics pipeline (6 steps)
│   └── error-recovery/         # Error handling (5 steps)
├── services/
│   └── memory/                 # Memory integration services
└── examples/                   # Example workflows
motia.config.ts                  # Motia configuration
requirements.txt                 # Python dependencies
```

Steps are auto-discovered from your `steps/` or `src/` directories - no manual registration required.

## Master Application Flow

This project includes a complete, production-ready master application workflow that combines all subsystems with comprehensive error handling and fallback mechanisms.

### Overview

The Master Application Flow is a comprehensive, all-in-one workflow that orchestrates all subsystems with extensive error handling, fallback mechanisms, and interconnected nodes. This represents a complete software application with all necessary components.

**Key Features:**
- 20+ interconnected steps
- Complete error handling with 5 fallback strategies
- Memory integration throughout
- Security (authentication, authorization, rate limiting)
- Multi-channel notifications
- Real-time monitoring and metrics
- Complete audit trail

### Quick Start

```bash
# Start the development server
npm run dev

# Test the master orchestrator
curl -X POST http://localhost:3000/master/execute \
  -H "Content-Type: application/json" \
  -d '{
    "operation": "create",
    "subsystem": "order",
    "data": {
      "customerId": "user-123",
      "items": [{"id": "prod-1", "price": 99.99, "quantity": 1}],
      "paymentMethod": "credit-card"
    },
    "userId": "user-123",
    "fallbackEnabled": true
  }'
```

### Available Workflows

1. **Master Application Flow** - Complete system workflow (20+ steps)
2. **Data Pipeline Flow** - ETL operations (4 steps)
3. **Approval Flow** - Multi-level approvals (7 steps)
4. **Integration Flow** - API orchestration (5 steps)
5. **Analytics Flow** - Analytics pipeline (6 steps)
6. **Error Recovery Flow** - Error handling (5 steps)

See [src/workflows/README.md](./src/workflows/README.md) for detailed documentation on all workflows.

### Documentation

- [Workflows Documentation](./src/workflows/README.md) - Complete workflow documentation
- [Master Application Flow](./src/workflows/master-application/README.md) - Master flow details
- [Complete System Overview](./COMPLETE_SYSTEM_OVERVIEW.md) - System architecture

## Learn More

- [Documentation](https://motia.dev/docs) - Complete guides and API reference
- [Quick Start Guide](https://motia.dev/docs/getting-started/quick-start) - Detailed getting started tutorial
- [Core Concepts](https://motia.dev/docs/concepts/overview) - Learn about Steps and Motia architecture
- [Discord Community](https://discord.gg/motia) - Get help and connect with other developers