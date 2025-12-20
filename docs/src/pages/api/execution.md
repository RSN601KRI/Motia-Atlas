---
layout: ../../layouts/DocsLayout.astro
title: Execution API
description: Complete Execution API reference
---

# Execution API

## execution.getId()

Gets the execution ID.

```typescript
execution.getId(): string
```

**Returns:** `string` - Execution ID

## execution.getState()

Gets the current workflow state.

```typescript
execution.getState(): Record<string, any>
```

**Returns:** `Record<string, any>` - State from all steps

**Example:**
```typescript
const state = execution.getState();
console.log(state.evaluate_risk?.decision);
```

## execution.getStepResults()

Gets results from all steps.

```typescript
execution.getStepResults(): Map<string, StepDecision>
```

**Returns:** `Map<string, StepDecision>` - Step results

**Example:**
```typescript
const results = execution.getStepResults();
const riskDecision = results.get("evaluate_risk");
console.log(riskDecision?.decision);
```

## execution.getMetadata()

Gets execution metadata.

```typescript
execution.getMetadata(): ExecutionMetadata
```

**Returns:** `ExecutionMetadata` - Execution metadata

**Example:**
```typescript
const metadata = execution.getMetadata();
console.log(metadata.status);
console.log(metadata.startedAt);
```

## execution.pause()

Pauses the execution.

```typescript
execution.pause(reason: string): Promise<void>
```

**Parameters:**
- `reason` (string) - Reason for pausing

**Returns:** `Promise<void>`

**Example:**
```typescript
await execution.pause("Manual review required");
```

## execution.resume()

Resumes a paused execution.

```typescript
execution.resume(resumeData?: Record<string, any>): Promise<void>
```

**Parameters:**
- `resumeData` (Record<string, any>, optional) - Data to resume with

**Returns:** `Promise<void>`

**Example:**
```typescript
await execution.resume({ approved: true });
```

## execution.replay()

Replays the execution with different options.

```typescript
execution.replay(options: ReplayOptions): Promise<Execution>
```

**Parameters:**
- `options` (ReplayOptions) - Replay options

**Returns:** `Promise<Execution>` - New execution instance

**ReplayOptions:**
```typescript
interface ReplayOptions {
  mode: "exact" | "policy-aware" | "memory-informed";
  overrides?: Record<string, any>;
  fromStep?: string;
  skipSteps?: string[];
}
```

**Example:**
```typescript
// Exact replay
const replayed = await execution.replay({ mode: "exact" });

// Policy-aware replay
const replayed = await execution.replay({
  mode: "policy-aware",
  overrides: { policyVersion: "v2" }
});

// Memory-informed replay
const replayed = await execution.replay({ mode: "memory-informed" });
```

## execution.linkOutcome()

Links an outcome to the execution.

```typescript
execution.linkOutcome(outcome: Outcome): Promise<void>
```

**Parameters:**
- `outcome` (Outcome) - Outcome data

**Outcome:**
```typescript
interface Outcome {
  success: boolean;
  data?: any;
  timestamp?: string;
}
```

**Returns:** `Promise<void>`

**Example:**
```typescript
await execution.linkOutcome({
  success: true,
  data: { refundId: "ref_123" }
});
```

## ExecutionMetadata

```typescript
interface ExecutionMetadata {
  id: string;
  workflowId: string;
  status: "running" | "completed" | "paused" | "failed";
  startedAt: string;
  completedAt?: string;
  pausedAt?: string;
  pausedReason?: string;
}
```

## Complete Example

```typescript
// Execute workflow
const execution = await workflow.execute({ userId: "u123", amount: 100 });

// Get execution ID
const id = execution.getId();

// Get state
const state = execution.getState();
console.log("State:", state);

// Get step results
const results = execution.getStepResults();
results.forEach((decision, stepName) => {
  console.log(`${stepName}: ${decision.decision}`);
});

// Pause execution
await execution.pause("Manual review");

// Resume execution
await execution.resume({ approved: true });

// Replay with different policy
const replayed = await execution.replay({
  mode: "policy-aware",
  overrides: { policyVersion: "v2" }
});

// Link outcome
await execution.linkOutcome({
  success: true,
  data: { result: "success" }
});
```

## Next Steps

- [Workflow API](/api/workflow) - Workflow methods
- [Memory API](/api/memory) - Memory interface
- [Replay Modes](/guides/replay-modes) - Learn about replay

