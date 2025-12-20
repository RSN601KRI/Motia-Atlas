---
layout: ../../layouts/DocsLayout.astro
title: Replay Modes
description: Replay workflows with different modes
---

# Replay Modes

MDWR supports three replay modes for testing, debugging, and policy optimization.

## Exact Replay

Replays the workflow with the exact same decisions:

```typescript
const execution = await workflow.execute({ amount: 1000 });

const replayed = await execution.replay({ mode: "exact" });
```

Use cases:
- Testing workflow logic
- Debugging issues
- Auditing decisions

## Policy-Aware Replay

Replays with different policy parameters:

```typescript
const execution = await workflow.execute({
  amount: 1500,
  policyVersion: "v1"
});

const replayed = await execution.replay({
  mode: "policy-aware",
  overrides: {
    policyVersion: "v2"
  }
});
```

Use cases:
- Testing policy changes
- Comparing policy versions
- Optimizing parameters

## Memory-Informed Replay

Replays using accumulated historical insights:

```typescript
const execution = await workflow.execute({ amount: 1000 });

const replayed = await execution.replay({
  mode: "memory-informed"
});
```

Use cases:
- Learning from history
- Improving decisions over time
- Adapting to patterns

## Replay Options

```typescript
interface ReplayOptions {
  mode: "exact" | "policy-aware" | "memory-informed";
  overrides?: Record<string, any>;
  fromStep?: string;
  skipSteps?: string[];
}
```

### Replay from Specific Step

```typescript
await execution.replay({
  mode: "policy-aware",
  fromStep: "evaluate_risk",
  overrides: { policyVersion: "v3" }
});
```

### Skip Steps

```typescript
await execution.replay({
  mode: "exact",
  skipSteps: ["validate_input"]
});
```

## Comparing Replays

```typescript
const original = await workflow.execute({ amount: 1500 });
const replayed = await original.replay({
  mode: "policy-aware",
  overrides: { policyVersion: "v2" }
});

// Compare decisions
const originalDecision = original.getStepResults().get("evaluate_risk");
const replayedDecision = replayed.getStepResults().get("evaluate_risk");

console.log("Original:", originalDecision?.decision);
console.log("Replayed:", replayedDecision?.decision);
```

## Best Practices

### 1. Use Exact Replay for Testing

```typescript
// Test that workflow produces consistent results
const exec1 = await workflow.execute(input);
const exec2 = await exec1.replay({ mode: "exact" });

expect(exec1.getStepResults()).toEqual(exec2.getStepResults());
```

### 2. Use Policy-Aware for Optimization

```typescript
// Test different thresholds
const results = [];
for (const threshold of [1000, 2000, 3000]) {
  const replayed = await execution.replay({
    mode: "policy-aware",
    overrides: { threshold }
  });
  results.push({ threshold, decision: replayed.getStepResults() });
}
```

### 3. Use Memory-Informed for Learning

```typescript
// Let workflow learn from accumulated decisions
const replayed = await execution.replay({
  mode: "memory-informed"
});
```

## Next Steps

- [Creating Workflows](/guides/creating-workflows) - Build workflows
- [Examples](/examples/replay) - See replay examples
- [API Reference](/api/execution) - Complete API docs

