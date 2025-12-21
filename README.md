# MDWR - Memory-Driven Workflow Runtime

Build explainable, replayable, and memory-aware workflows with Motia and Mem0.

## What is MDWR?

MDWR combines workflow orchestration with operational decision memory to create workflows that:
- Remember every decision and why it was made
- Explain decisions automatically (compile-time enforced)
- Learn from past decisions and outcomes
- Replay with different policies or memory-informed insights

### Enterprise Features

The SDK includes production-ready features:
- **Middleware System**: Authentication, validation, logging, retry, and memory middleware
- **Type Safety**: Full TypeScript support with Zod validation
- **Error Handling**: Automatic retries with exponential backoff
- **State Management**: Cross-step state management utilities
- **Event System**: Event-driven communication between workflows
- **Memory Integration**: Automatic memory search and storage
- **Observability**: Built-in logging and monitoring hooks

See [ROBUST_SDK.md](packages/mdwr-sdk/ROBUST_SDK.md) for comprehensive documentation.

## Architecture

MDWR uses:
- **Motia** as the backend runtime (event-driven, long-running)
- **Mem0** as the memory layer (decision storage and similarity search)
- **Redis** for local memory storage (via Docker)

```
Developer SDK → MDWR Control Plane → Motia Runtime + Mem0/Redis
```

## Quick Start

### Prerequisites

- Node.js 18+ and npm
- Python 3.9+ and pip
- Docker and Docker Compose

### Step 1: Start Redis

```bash
docker-compose up -d redis
```

Verify Redis is running:
```bash
docker exec mdwr-redis redis-cli ping
# Should return: PONG
```

### Step 2: Setup MDWR SDKs

**TypeScript SDK:**
```bash
cd packages/mdwr-sdk
npm install
npm run build
cd ../..
```

**Python SDK:**
```bash
cd packages/mdwr
pip install -e .
cd ../..
```

### Step 3: Initialize MDWR Project

```bash
npx mdwr init
```

This creates:
- `mdwr.config.json` - Configuration
- `workflows/` - Your workflows directory
- `workflows/example.ts` - Example workflow

### Step 4: Start Motia

Navigate to the `motia-atlas` directory (your working Motia project):

```bash
cd motia-atlas
npm install
npm run dev
```

Motia Workbench will be available at `http://localhost:3000`.

### Step 5: Create and Deploy Workflow

Create a workflow in `workflows/refund.ts`:

```typescript
import { Workflow } from "@mdwr/sdk";

const refundWorkflow = Workflow.create("refund_v1")
  .step("evaluate_risk", async (ctx) => {
    // Query memory for similar decisions
    const insights = await ctx.memory.similar({
      situation: "refund_decision",
      context: {
        amount: ctx.input.amount,
        userTier: ctx.input.userTier || "standard"
      }
    });

    let decision = "approve";
    let reason = "Standard approval";
    let confidence = 0.8;

    // Use historical insights
    if (insights.length > 0) {
      const best = insights[0];
      if (best.outcome?.success) {
        decision = best.decision.decision;
        reason = `Based on similar decision: ${best.decision.reason}`;
        confidence = Math.min(0.95, (best.decision.confidence || 0.8) + 0.1);
      }
    }

    // Business logic
    if (ctx.input.amount > 1000) {
      decision = "manual_review";
      reason = "High amount requires review";
      confidence = 0.9;
    }

    return {
      decision,
      reason,
      confidence,
      metadata: {
        similarDecisions: insights.length
      }
    };
  }, true) // decision_required = true
  .step("issue_refund", async (ctx) => {
    if (ctx.state.evaluate_risk?.decision !== "approve") {
      return {
        decision: "skip",
        reason: "Not approved in risk evaluation",
        confidence: 1.0
      };
    }

    console.log(`Refunding $${ctx.input.amount} to user ${ctx.input.userId}`);
    
    return {
      decision: "completed",
      reason: "Refund issued successfully",
      confidence: 1.0
    };
  }, true);

export default refundWorkflow;
```

Deploy the workflow:

```bash
npx ts-node scripts/deploy.ts
```

This generates Motia steps in `motia-atlas/src/refund_v1/` directory.

### Step 6: Execute Workflow

```bash
npx ts-node scripts/execute.ts refund_v1
```

Or test via Motia Workbench at `http://localhost:3000`:
- See workflow diagram
- Test API endpoints
- View logs and state in real-time

## Key Features

### 1. Automatic Memory Storage

Every decision is automatically stored with:
- Decision and reason
- Confidence score
- Full context snapshot
- Eventual outcome (async)

### 2. Compile-Time Explainability

Every step that requires a decision must return:
```typescript
{
  decision: string;
  reason: string;
  confidence?: number;
  metadata?: object;
}
```

This is enforced at compile time (TypeScript) or runtime (Python with Pydantic).

### 3. Memory-Informed Decisions

Query similar historical decisions:
```typescript
const insights = await ctx.memory.similar({
  situation: "refund_decision",
  context: { amount: 120, userTier: "gold" }
});
```

### 4. Replay Modes

```typescript
// Exact replay
await execution.replay({ mode: "exact" });

// Policy-aware replay
await execution.replay({
  mode: "policy-aware",
  overrides: { policyVersion: "v3" }
});

// Memory-informed replay
await execution.replay({ mode: "memory-informed" });
```

## Project Structure

```
Motia-Atlas/
├── motia-atlas/              # Working Motia project
│   ├── src/                  # Motia steps (auto-generated by MDWR)
│   │   └── refund_v1/        # Workflow steps
│   ├── motia.config.ts       # Motia configuration
│   └── package.json
├── packages/
│   ├── mdwr-sdk/             # TypeScript SDK
│   └── mdwr/                 # Python SDK
├── workflows/                # Your MDWR workflows
├── scripts/                  # Deployment and execution scripts
├── docker-compose.yml        # Redis setup
└── README.md                 # This file
```

## Integration with Motia

MDWR workflows are automatically converted to Motia Steps and deployed to `motia-atlas/src/`:

1. **Entry Step**: API endpoint (`/workflows/{id}/execute`)
2. **Workflow Steps**: Event-driven steps with subscribe/emit
3. **State Management**: Uses Motia's `state.get(groupId, key)` and `state.set(groupId, key, value)`
4. **Auto-Discovery**: Steps placed in `motia-atlas/src/{workflow}/` directory
5. **Workbench**: Visual debugging at `http://localhost:3000`

### How It Works

1. **Define Workflow**: Create workflow in `workflows/` using MDWR SDK
2. **Deploy**: Run `npx ts-node scripts/deploy.ts` to generate Motia steps
3. **Auto-Discovery**: Motia automatically discovers steps from `motia-atlas/src/`
4. **Execute**: Steps run through Motia's event system
5. **Debug**: Use Motia Workbench to visualize and debug

### Generated Step Format

MDWR generates Motia-compliant steps:

**TypeScript Step:**
```typescript
import type { ApiRouteConfig, Handlers } from 'motia';

export const config: ApiRouteConfig = {
  name: 'RefundV1Entry',
  type: 'api',
  path: '/workflows/refund_v1/execute',
  method: 'POST',
  emits: ['refund_v1.started'],
  flows: ['refund_v1-flow']
};

export const handler: Handlers['RefundV1Entry'] = async (_, { emit, logger, state }) => {
  // MDWR-generated handler
};
```

**Python Step:**
```python
config = {
    "name": "RefundV1EvaluateRisk",
    "type": "event",
    "subscribes": ["refund_v1.started"],
    "emits": ["refund_v1.evaluate_risk.completed"],
    "flows": ["refund_v1-flow"]
}

async def handler(input_data, context):
    # MDWR-generated handler
```

## Usage Examples

### TypeScript

```typescript
import { Workflow } from "@mdwr/sdk";

const workflow = Workflow.create("my_workflow_v1")
  .step("step1", async (ctx) => {
    const insights = await ctx.memory.similar({
      situation: "my_decision",
      context: ctx.input
    });

    return {
      decision: "proceed",
      reason: "Based on historical patterns",
      confidence: 0.85
    };
  }, true);

await workflow.deploy();
const execution = await workflow.execute({ userId: "u123" });
```

### Python

```python
from mdwr import Workflow

workflow = Workflow.create("my_workflow_v1")

@workflow.step("step1", decision_required=True)
async def step1(ctx):
    insights = await ctx.memory.similar(
        situation="my_decision",
        context=ctx.input
    )
    
    return {
        "decision": "proceed",
        "reason": "Based on historical patterns",
        "confidence": 0.85
    }

await workflow.deploy()
execution = await workflow.execute({"userId": "u123"})
```

## Memory Configuration

### Local Development (Mock Memory)

Default configuration uses mock memory - no setup required:

```json
{
  "memory": {
    "provider": "mock",
    "collection": "mdwr_decisions"
  }
}
```

### Production (Mem0)

1. Get Mem0 API key from https://mem0.ai
2. Update `mdwr.config.json`:
   ```json
   {
     "memory": {
       "provider": "mem0",
       "collection": "mdwr_decisions"
     }
   }
   ```
3. Set environment variable:
   ```bash
   export MEM0_API_KEY=your-key
   ```

## Development Workflow

1. **Start Services**:
   ```bash
   # Terminal 1: Redis
   docker-compose up redis

   # Terminal 2: Motia (in motia-atlas directory)
   cd motia-atlas
   npm run dev
   ```

2. **Create Workflow**:
   - Define workflow in `workflows/` directory
   - Use TypeScript or Python

3. **Deploy**:
   ```bash
   npx ts-node scripts/deploy.ts
   ```

4. **Test**:
   - Use Motia Workbench at `http://localhost:3000`
   - Or execute programmatically: `npx ts-node scripts/execute.ts workflow_name`

## Advanced Features

### Phase 2 Features

- **Semantic Replay**: Advanced similarity matching with outcome awareness
- **Outcome Tracking**: Link outcomes to decisions
- **Memory-Based Branching**: Dynamic branching based on historical decisions
- **Anomaly Detection**: Detect decision deviations from patterns

### Phase 3 Features

- **AI-Assisted Decisions**: AI-powered decision making with memory context
- **Memory Optimization**: Cleanup, deduplication, compression
- **Policy Simulation**: Test policies, compare versions, optimize parameters

See `packages/mdwr-sdk/src/` for implementation details.

## Troubleshooting

### Redis Connection Issues

```bash
# Check if Redis is running
docker-compose ps

# Check Redis logs
docker-compose logs redis

# Restart Redis
docker-compose restart redis
```

### Motia Not Running

```bash
# Ensure you're in motia-atlas directory
cd motia-atlas

# Check if dependencies are installed
npm install

# Start Motia
npm run dev
```

### Workflow Not Deploying

1. Check Motia is running (`http://localhost:3000`)
2. Verify workflow syntax is correct
3. Check `motia-atlas/src/` directory for generated steps
4. Review console for errors

### Memory Issues

- In development, mock memory is used automatically
- For production, configure Mem0 API key
- Check `mdwr.config.json` for memory provider setting

## Configuration

### Environment Variables

```bash
# Motia (configured in motia-atlas/motia.config.ts)
REDIS_HOST=localhost
REDIS_PORT=6379

# Mem0 (for production)
MEM0_API_KEY=your-mem0-key

# MDWR
MDWR_ENV=development
MDWR_MEMORY_PROVIDER=mock
```

### MDWR Config (`mdwr.config.json`)

```json
{
  "workflows": [],
  "memory": {
    "provider": "mock",
    "collection": "mdwr_decisions"
  }
}
```

## API Reference

### Workflow

```typescript
Workflow.create(id: string, version?: string): Workflow
workflow.step(name: string, handler: StepHandler, decisionRequired?: boolean): Workflow
workflow.execute(input: any): Promise<Execution>
workflow.deploy(): Promise<void>
```

### Execution

```typescript
execution.pause(reason: string): Promise<void>
execution.resume(resumeData?: Record<string, any>): Promise<void>
execution.replay(options: ReplayOptions): Promise<Execution>
execution.getState(): Record<string, any>
execution.getStepResults(): Map<string, StepDecision>
```

### Memory

```typescript
ctx.memory.similar(params: {
  situation: string;
  context?: Record<string, any>;
  crossWorkflow?: string[];
}): Promise<MemoryInsight[]>

ctx.memory.query(params: {
  workflowId?: string;
  stepName?: string;
  decision?: string;
  limit?: number;
}): Promise<StoredDecision[]>
```

## Examples

Comprehensive examples in `examples/` directory. View all examples on [GitHub](https://github.com/SpandanM110/Motia-Atlas/tree/main/examples).

### Basic Workflow

Simple 3-step workflow demonstrating MDWR fundamentals:

```typescript
import { Workflow } from "@mdwr/sdk";

const basicWorkflow = Workflow.create("basic_v1")
  .step("validate_input", async (ctx) => {
    const { userId, amount } = ctx.input;
    
    if (!userId || !amount) {
      return {
        decision: "reject",
        reason: "Missing required fields",
        confidence: 1.0
      };
    }
    
    return {
      decision: "approve",
      reason: "Input validation passed",
      confidence: 1.0
    };
  }, true)
  .step("process_data", async (ctx) => {
    if (ctx.state.validate_input?.decision !== "approve") {
      return { decision: "skip", reason: "...", confidence: 1.0 };
    }
    
    return {
      decision: "completed",
      reason: "Processing completed",
      confidence: 1.0
    };
  }, true);

export default basicWorkflow;
```

**View full example:** [`examples/basic-workflow.ts`](./examples/basic-workflow.ts)

### Refund Workflow

E-commerce refund with memory integration:

```typescript
import { Workflow } from "@mdwr/sdk";

const refundWorkflow = Workflow.create("refund_v1")
  .step("evaluate_risk", async (ctx) => {
    // Query memory for similar decisions
    const insights = await ctx.memory.similar({
      situation: "refund_decision",
      context: {
        amount: ctx.input.amount,
        userTier: ctx.input.userTier
      }
    });

    let decision = "approve";
    let reason = "Standard approval";
    
    // Use historical insights
    if (insights.length > 0) {
      const best = insights[0];
      if (best.outcome?.success) {
        decision = best.decision.decision;
        reason = `Based on similar decision: ${best.decision.reason}`;
      }
    }

    // Business logic
    if (ctx.input.amount > 1000) {
      decision = "manual_review";
      reason = "High amount requires review";
    }

    return { decision, reason, confidence: 0.9 };
  }, true)
  .step("issue_refund", async (ctx) => {
    if (ctx.state.evaluate_risk?.decision !== "approve") {
      return { decision: "skip", reason: "Not approved", confidence: 1.0 };
    }
    
    return { decision: "completed", reason: "Refund issued", confidence: 1.0 };
  }, true);

export default refundWorkflow;
```

**View full example:** [`examples/refund-workflow.ts`](./examples/refund-workflow.ts)

### Available Examples

- **Basic Workflow** (`basic-workflow.ts` / `basic-workflow.py`) - Learning fundamentals
- **Refund Workflow** (`refund-workflow.ts` / `refund-workflow.py`) - Memory integration
- **Approval Workflow** (`approval-workflow.ts`) - Multi-level approvals
- **Order Processing** (`order-processing.ts`) - E-commerce fulfillment
- **Content Moderation** (`content-moderation.ts`) - AI/ML decisions
- **Replay Examples** (`replay-examples.ts`) - Replay modes

### Running Examples

```bash
# Deploy all workflows
npx ts-node scripts/deploy.ts

# Execute specific workflow
npx ts-node scripts/execute.ts refund_v1

# View in Motia Workbench
cd motia-atlas && npm run dev
# Open http://localhost:3000
```

See [examples/README.md](./examples/README.md) for detailed guide.

## Documentation

- **[Documentation Site](./docs/)** - Full documentation (Astro)
- [Planning.md](./Planning.md) - Full design specification

### Running Documentation Locally

```bash
cd docs
npm install
npm run dev
```

Visit `http://localhost:4321` to view the documentation.

## License

MIT
