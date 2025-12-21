# MDWR Robust SDK - Comprehensive Guide

## Overview

The MDWR SDK is a production-ready, enterprise-grade workflow orchestration framework that combines:
- **Workflow Orchestration** with Motia runtime
- **Memory-Driven Decisions** with Mem0 integration
- **Middleware System** for cross-cutting concerns
- **Type Safety** with TypeScript
- **Error Handling & Retries** built-in
- **State Management** across steps
- **Event-Driven Architecture** for loose coupling

## Core Concepts

### 1. Workflow Definition

Workflows are defined using a fluent API:

```typescript
import { Workflow } from "@mdwr/sdk";

const myWorkflow = Workflow.create("my_workflow", "1.0")
  .step("step1", async (ctx) => {
    // Step logic
    return {
      decision: "proceed",
      reason: "Step completed successfully",
      confidence: 0.95,
    };
  })
  .step("step2", async (ctx) => {
    // Access previous step results
    const step1Result = ctx.state["step1"];
    // ...
  });
```

### 2. Middleware System

Middleware provides cross-cutting concerns:

#### Memory Middleware
Automatically searches for and stores memories:

```typescript
import { createMemoryMiddleware } from "@mdwr/sdk";

const memoryMiddleware = createMemoryMiddleware({
  maxMemories: 5,
  autoStore: true,
});

myWorkflow.step("my_step", handler)
  .use(memoryMiddleware);
```

#### Validation Middleware
Validates input using Zod schemas:

```typescript
import { createValidationMiddleware } from "@mdwr/sdk";
import { z } from "zod";

const validationMiddleware = createValidationMiddleware({
  schema: z.object({
    userId: z.string(),
    amount: z.number().positive(),
  }),
});

myWorkflow.step("my_step", handler)
  .use(validationMiddleware);
```

#### Authentication Middleware
Handles authentication and authorization:

```typescript
import { createAuthMiddleware } from "@mdwr/sdk";

const authMiddleware = createAuthMiddleware({
  tokenExtractor: (ctx) => ctx.input.token,
  tokenValidator: async (token) => {
    // Validate token and return user info
    return { userId: "user-123", roles: ["admin"] };
  },
  requiredRoles: ["admin"],
});

myWorkflow.step("my_step", handler)
  .use(authMiddleware);
```

#### Logging Middleware
Structured logging for steps:

```typescript
import { createLoggingMiddleware } from "@mdwr/sdk";

const loggingMiddleware = createLoggingMiddleware({
  level: 'info',
  logInput: true,
  logOutput: true,
  logTiming: true,
});

myWorkflow.step("my_step", handler)
  .use(loggingMiddleware);
```

#### Retry Middleware
Automatic retry with exponential backoff:

```typescript
import { createRetryMiddleware } from "@mdwr/sdk";

const retryMiddleware = createRetryMiddleware({
  maxAttempts: 3,
  initialDelay: 1000,
  backoffMultiplier: 2,
  shouldRetry: (error, attempt) => {
    // Custom retry logic
    return error.message.includes('timeout');
  },
});

myWorkflow.step("my_step", handler)
  .use(retryMiddleware);
```

#### Composing Middleware

Chain multiple middleware:

```typescript
import { composeMiddleware } from "@mdwr/sdk";

const middlewareChain = composeMiddleware([
  loggingMiddleware,
  validationMiddleware,
  authMiddleware,
  memoryMiddleware,
  retryMiddleware,
]);

myWorkflow.step("my_step", handler)
  .use(middlewareChain);
```

### 3. Memory Integration

#### Automatic Memory Search

The memory middleware automatically searches for relevant memories before step execution:

```typescript
myWorkflow.step("process_refund", async (ctx) => {
  // Access relevant memories
  const relevantMemories = ctx.memory?.relevant || [];
  
  if (relevantMemories.length > 0) {
    const topMemory = relevantMemories[0];
    // Use memory insight in decision making
    console.log('Memory insight:', topMemory.memory);
  }
  
  // Your logic here
});
```

#### Manual Memory Operations

You can also use the memory client directly:

```typescript
import { Mem0MemoryClient } from "@mdwr/sdk";

const memoryClient = new Mem0MemoryClient();

// Search for similar decisions
const insights = await memoryClient.similar({
  situation: "refund_decision",
  context: { amount: 100, userTier: "premium" },
});

// Store a decision
await memoryClient.store({
  workflowId: "refund_workflow",
  workflowVersion: "1.0",
  stepName: "process_refund",
  decision: "approved",
  reason: "Customer is premium tier",
  confidence: 0.95,
  context: { amount: 100 },
  timestamp: new Date(),
  executionId: "exec-123",
});
```

### 4. State Management

State is automatically managed across steps:

```typescript
myWorkflow
  .step("step1", async (ctx) => {
    // Set state
    ctx.state["myKey"] = "myValue";
    return { decision: "proceed", reason: "..." };
  })
  .step("step2", async (ctx) => {
    // Access state from previous steps
    const value = ctx.state["myKey"];
    const step1Result = ctx.state["step1"];
    // ...
  });
```

### 5. Event System

Emit events for downstream processing:

```typescript
myWorkflow.step("process_order", async (ctx) => {
  // Process order
  const orderId = "ORD-123";
  
  // Emit event
  await ctx.emit({
    topic: "order.processed",
    data: {
      orderId,
      timestamp: new Date().toISOString(),
    },
  });
  
  return { decision: "completed", reason: "..." };
});
```

### 6. Error Handling

Errors are handled gracefully with retry support:

```typescript
const retryMiddleware = createRetryMiddleware({
  maxAttempts: 3,
  initialDelay: 1000,
  backoffMultiplier: 2,
  shouldRetry: (error, attempt) => {
    // Only retry on network errors
    return error.message.includes('ECONNREFUSED');
  },
});

myWorkflow.step("api_call", async (ctx) => {
  // This will automatically retry on failure
  const response = await fetch('https://api.example.com');
  return { decision: "success", reason: "..." };
})
.use(retryMiddleware);
```

### 7. Execution Lifecycle

```typescript
// Create and start execution
const execution = await myWorkflow.execute({
  orderId: "ORD-123",
  amount: 99.99,
});

// Get execution status
const status = execution.getStatus(); // "pending" | "running" | "completed" | "failed"

// Get results
const results = execution.getResults();

// Pause execution (if supported)
await execution.pause();

// Resume execution
await execution.resume();
```

### 8. Deployment to Motia

Deploy workflows to Motia runtime:

```typescript
// Deploy workflow
await myWorkflow.deploy();

// The workflow is now available in Motia runtime
// Steps are auto-discovered and registered
```

## Best Practices

### 1. Decision Requirements

Always return decisions for critical steps:

```typescript
myWorkflow.step("critical_step", async (ctx) => {
  return {
    decision: "approved", // Required
    reason: "All checks passed", // Required
    confidence: 0.95, // Optional but recommended
    metadata: { // Optional
      checkId: "check-123",
    },
  };
}, true); // Mark as decision required
```

### 2. Middleware Ordering

Order middleware carefully:

```typescript
// Good: Logging first, validation before business logic
const middleware = composeMiddleware([
  loggingMiddleware,      // 1. Log everything
  validationMiddleware,   // 2. Validate input
  authMiddleware,         // 3. Check auth
  memoryMiddleware,       // 4. Enrich with memory
  retryMiddleware,         // 5. Retry on failure
]);
```

### 3. Error Handling

Handle errors gracefully:

```typescript
myWorkflow.step("risky_operation", async (ctx) => {
  try {
    // Risky operation
    const result = await riskyCall();
    return {
      decision: "success",
      reason: "Operation completed",
      confidence: 0.9,
    };
  } catch (error) {
    return {
      decision: "failed",
      reason: `Operation failed: ${error.message}`,
      confidence: 1.0,
      metadata: { error: error.message },
    };
  }
});
```

### 4. Memory Usage

Use memory insights to improve decisions:

```typescript
myWorkflow.step("make_decision", async (ctx) => {
  const memories = ctx.memory?.relevant || [];
  
  // Use historical decisions to inform current decision
  if (memories.length > 0) {
    const similarDecisions = memories.filter(m => m.score > 0.8);
    const outcomes = similarDecisions.map(m => m.metadata?.outcome);
    
    // Learn from past outcomes
    const successRate = outcomes.filter(o => o === 'success').length / outcomes.length;
    
    if (successRate > 0.9) {
      return {
        decision: "proceed",
        reason: "Historical success rate is high",
        confidence: successRate,
      };
    }
  }
  
  // Default decision
  return {
    decision: "review",
    reason: "Insufficient historical data",
    confidence: 0.5,
  };
});
```

## Configuration

### Environment Variables

```bash
# Mem0 API Key (for memory integration)
MEM0_API_KEY=your-api-key-here

# Motia Configuration (if needed)
MOTIA_REDIS_HOST=localhost
MOTIA_REDIS_PORT=6379
```

### TypeScript Configuration

Ensure your `tsconfig.json` includes:

```json
{
  "compilerOptions": {
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true
  }
}
```

## Examples

See `examples/robust-workflow.ts` for a comprehensive example demonstrating:
- Multi-step workflow
- Middleware composition
- Memory integration
- Validation
- Error handling
- State management
- Event emission

## API Reference

See the main README.md for complete API documentation.

## Support

For issues, questions, or contributions, please refer to the main project README.

