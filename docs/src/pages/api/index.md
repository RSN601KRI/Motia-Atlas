---
layout: ../../layouts/DocsLayout.astro
title: API Reference
description: Complete MDWR API documentation
---

# API Reference

Complete API documentation for MDWR SDKs (TypeScript and Python).

## Core APIs

### [Workflow API](/api/workflow)
Create and manage workflows.

```typescript
Workflow.create(id: string, version?: string): Workflow
workflow.step(name: string, handler: StepHandler, decisionRequired?: boolean): Workflow
workflow.execute(input: any): Promise<Execution>
workflow.deploy(): Promise<void>
```

### [Execution API](/api/execution)
Manage workflow executions.

```typescript
execution.getId(): string
execution.getState(): Record<string, any>
execution.getStepResults(): Map<string, StepDecision>
execution.pause(reason: string): Promise<void>
execution.resume(resumeData?: Record<string, any>): Promise<void>
execution.replay(options: ReplayOptions): Promise<Execution>
execution.linkOutcome(outcome: Outcome): Promise<void>
```

### [Memory API](/api/memory)
Query historical decisions and find similar patterns.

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

## Type Definitions

### StepDecision

```typescript
interface StepDecision {
  decision: string;              // Required
  reason: string;                // Required
  confidence?: number;           // Optional (0-1)
  metadata?: Record<string, any>; // Optional
}
```

### StepContext

```typescript
interface StepContext {
  input: any;                    // Workflow input
  state: Record<string, any>;    // State from previous steps
  memory: MemoryInterface;       // Memory interface
}
```

### MemoryInsight

```typescript
interface MemoryInsight {
  decision: {
    decision: string;
    reason: string;
    confidence?: number;
  };
  context: {
    input: any;
    state: any;
    metadata?: any;
  };
  outcome?: {
    success: boolean;
    data?: any;
  };
  similarity: number;        // 0-1 similarity score
  timestamp: string;
  workflowId: string;
  stepName: string;
}
```

### ReplayOptions

```typescript
interface ReplayOptions {
  mode: "exact" | "policy-aware" | "memory-informed";
  overrides?: Record<string, any>;
  fromStep?: string;
  skipSteps?: string[];
}
```

## Quick Examples

### Create and Execute Workflow

```typescript
import { Workflow } from "@mdwr/sdk";

const workflow = Workflow.create("my_workflow_v1")
  .step("step1", async (ctx) => {
    return {
      decision: "proceed",
      reason: "Step completed",
      confidence: 1.0
    };
  }, true);

await workflow.deploy();
const execution = await workflow.execute({ userId: "u123" });
```

### Query Memory

```typescript
.step("decide", async (ctx) => {
  const insights = await ctx.memory.similar({
    situation: "my_decision",
    context: ctx.input
  });
  
  if (insights.length > 0) {
    const best = insights[0];
    return {
      decision: best.decision.decision,
      reason: best.decision.reason,
      confidence: best.decision.confidence
    };
  }
  
  return {
    decision: "default",
    reason: "No similar decisions found",
    confidence: 0.5
  };
}, true)
```

### Replay Execution

```typescript
const execution = await workflow.execute({ amount: 1000 });

const replayed = await execution.replay({
  mode: "policy-aware",
  overrides: { policyVersion: "v2" }
});
```

## Language Support

MDWR provides identical APIs for:

- **TypeScript/JavaScript** - `@mdwr/sdk`
- **Python** - `mdwr` package

Both SDKs produce identical behavior and results.

## Next Steps

- [Getting Started](/getting-started) - Learn the basics
- [Guides](/guides) - Learn advanced patterns
- [Examples](/examples) - See real-world usage

