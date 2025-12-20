---
layout: ../../layouts/DocsLayout.astro
title: Workflow API
description: Complete Workflow API reference
---

# Workflow API

## Workflow.create()

Creates a new workflow instance.

```typescript
Workflow.create(id: string, version?: string): Workflow
```

**Parameters:**
- `id` (string) - Unique workflow identifier
- `version` (string, optional) - Workflow version

**Returns:** `Workflow` instance

**Example:**
```typescript
const workflow = Workflow.create("refund_v1");
```

## workflow.step()

Adds a step to the workflow.

```typescript
workflow.step(
  name: string,
  handler: StepHandler,
  decisionRequired?: boolean
): Workflow
```

**Parameters:**
- `name` (string) - Step name (must be unique)
- `handler` (StepHandler) - Step handler function
- `decisionRequired` (boolean, optional) - Whether step requires decision

**Returns:** `Workflow` instance (for chaining)

**Example:**
```typescript
workflow
  .step("step1", async (ctx) => {
    return { decision: "proceed", reason: "...", confidence: 1.0 };
  }, true)
  .step("step2", async (ctx) => {
    // ...
  }, true);
```

## workflow.execute()

Executes the workflow with input data.

```typescript
workflow.execute(input: any): Promise<Execution>
```

**Parameters:**
- `input` (any) - Input data for the workflow

**Returns:** `Promise<Execution>` - Execution instance

**Example:**
```typescript
const execution = await workflow.execute({
  userId: "u123",
  amount: 100
});
```

## workflow.deploy()

Deploys the workflow to Motia.

```typescript
workflow.deploy(): Promise<void>
```

**Returns:** `Promise<void>`

**Example:**
```typescript
await workflow.deploy();
```

## StepHandler

Step handler function signature:

```typescript
type StepHandler = (ctx: StepContext) => Promise<StepDecision>;
```

**StepContext:**
```typescript
interface StepContext {
  input: any;                    // Workflow input
  state: Record<string, any>;    // State from previous steps
  memory: MemoryInterface;       // Memory interface
}
```

**StepDecision:**
```typescript
interface StepDecision {
  decision: string;              // Required
  reason: string;                // Required
  confidence?: number;           // Optional (0-1)
  metadata?: Record<string, any>; // Optional
}
```

## Complete Example

```typescript
import { Workflow } from "@mdwr/sdk";

const workflow = Workflow.create("my_workflow_v1")
  .step("validate", async (ctx) => {
    if (!ctx.input.userId) {
      return {
        decision: "reject",
        reason: "Missing userId",
        confidence: 1.0
      };
    }
    
    return {
      decision: "approve",
      reason: "Validation passed",
      confidence: 0.9
    };
  }, true)
  .step("process", async (ctx) => {
    if (ctx.state.validate?.decision !== "approve") {
      return {
        decision: "skip",
        reason: "Validation failed",
        confidence: 1.0
      };
    }
    
    return {
      decision: "completed",
      reason: "Processing completed",
      confidence: 1.0
    };
  }, true);

// Deploy
await workflow.deploy();

// Execute
const execution = await workflow.execute({ userId: "u123" });
```

## Next Steps

- [Execution API](/api/execution) - Execution methods
- [Memory API](/api/memory) - Memory interface
- [Examples](/examples) - Real-world examples

