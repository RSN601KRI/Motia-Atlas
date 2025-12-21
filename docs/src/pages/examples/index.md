---
layout: ../../layouts/DocsLayout.astro
title: Examples
description: MDWR workflow examples
---

# Examples

Comprehensive examples demonstrating MDWR workflows for various use cases.

## Available Examples

### [Master Application Flow](/examples/master-application)
**Best for:** Complete system workflows with all subsystems

- 20+ interconnected steps
- Complete error handling with 5 fallback strategies
- Memory integration throughout
- Security (authentication, authorization, rate limiting)
- Multi-channel notifications
- Real-time monitoring and metrics
- Complete audit trail

**View on GitHub:** [`implementation/workflow-memory-layer/src/workflows/master-application/`](https://github.com/SpandanM110/Motia-Atlas/tree/main/implementation/workflow-memory-layer/src/workflows/master-application)

### [Basic Workflow](/examples/basic)
**Best for:** Learning MDWR fundamentals

- Simple 3-step workflow
- No memory integration
- Demonstrates basic step chaining
- Shows decision structure

**View on GitHub:** [`examples/basic-workflow.ts`](https://github.com/SpandanM110/Motia-Atlas/tree/main/examples/basic-workflow.ts)

### [Refund Workflow](/examples/refund)
**Best for:** Understanding memory integration

- Risk evaluation with memory queries
- Conditional step execution
- Memory-informed decision making
- Real-world e-commerce use case

**View on GitHub:** [`examples/refund-workflow.ts`](https://github.com/SpandanM110/Motia-Atlas/tree/main/examples/refund-workflow.ts)

### [Approval Workflow](/examples/approval)
**Best for:** Multi-level approvals and branching

- Multi-step approval chain
- Conditional branching based on decisions
- Memory-based approval thresholds
- Demonstrates workflow state management

**View on GitHub:** [`examples/approval-workflow.ts`](https://github.com/SpandanM110/Motia-Atlas/tree/main/examples/approval-workflow.ts)

### [Order Processing](/examples/order-processing)
**Best for:** E-commerce and fulfillment workflows

- Inventory check
- Payment processing
- Shipping calculation
- Order fulfillment with memory

**View on GitHub:** [`examples/order-processing.ts`](https://github.com/SpandanM110/Motia-Atlas/tree/main/examples/order-processing.ts)

### [Content Moderation](/examples/content-moderation)
**Best for:** AI/ML decision workflows

- Content analysis
- Risk scoring
- Automated moderation decisions
- Memory-based pattern learning

**View on GitHub:** [`examples/content-moderation.ts`](https://github.com/SpandanM110/Motia-Atlas/tree/main/examples/content-moderation.ts)

### [Replay Examples](/examples/replay)
**Best for:** Understanding workflow replay

- Exact replay
- Policy-aware replay
- Memory-informed replay
- Comparing replay modes

**View on GitHub:** [`examples/replay-examples.ts`](https://github.com/SpandanM110/Motia-Atlas/tree/main/examples/replay-examples.ts)

## Running Examples

### Deploy All Workflows

```bash
npx ts-node scripts/deploy.ts
```

### Execute Specific Workflow

```bash
npx ts-node scripts/execute.ts <workflow_name>
```

### View in Motia Workbench

1. Start Motia: `cd motia-atlas && npm run dev`
2. Open: `http://localhost:3000`
3. See workflow diagrams and test endpoints

## Integration Patterns

See the [examples directory on GitHub](https://github.com/SpandanM110/Motia-Atlas/tree/main/examples) for complete code.

### Quick Code Snippets

**Simple Decision:**
```typescript
const workflow = Workflow.create("simple")
  .step("decide", async (ctx) => {
    return {
      decision: "proceed",
      reason: "Simple decision",
      confidence: 1.0
    };
  }, true);
```

**Memory-Informed:**
```typescript
.step("decide", async (ctx) => {
  const insights = await ctx.memory.similar({
    situation: "my_decision",
    context: ctx.input
  });
  
  return { decision, reason, confidence };
}, true)
```

**Conditional Execution:**
```typescript
.step("next", async (ctx) => {
  if (ctx.state.previous?.decision !== "approve") {
    return { decision: "skip", reason: "...", confidence: 1.0 };
  }
  // Continue execution
}, true)
```

## Next Steps

- [Getting Started](/getting-started/quick-start) - Build your first workflow
- [Guides](/guides) - Learn advanced features
- [API Reference](/api) - Complete API docs

