---
layout: ../../layouts/DocsLayout.astro
title: Examples
description: MDWR workflow examples
---

# Examples

Comprehensive examples demonstrating MDWR workflows for various use cases.

## Available Examples

### Basic Workflow
**Best for:** Learning MDWR fundamentals

- Simple 3-step workflow
- No memory integration
- Demonstrates basic step chaining
- Shows decision structure

[View Example](/examples/basic)

### Refund Workflow
**Best for:** Understanding memory integration

- Risk evaluation with memory queries
- Conditional step execution
- Memory-informed decision making
- Real-world e-commerce use case

[View Example](/examples/refund)

### Approval Workflow
**Best for:** Multi-level approvals and branching

- Multi-step approval chain
- Conditional branching based on decisions
- Memory-based approval thresholds
- Demonstrates workflow state management

[View Example](/examples/approval)

### Order Processing
**Best for:** E-commerce and fulfillment workflows

- Inventory check
- Payment processing
- Shipping calculation
- Order fulfillment with memory

[View Example](/examples/order-processing)

### Content Moderation
**Best for:** AI/ML decision workflows

- Content analysis
- Risk scoring
- Automated moderation decisions
- Memory-based pattern learning

[View Example](/examples/content-moderation)

### Replay Examples
**Best for:** Understanding workflow replay

- Exact replay
- Policy-aware replay
- Memory-informed replay
- Comparing replay modes

[View Example](/examples/replay)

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

See the [examples directory](https://github.com/your-repo/examples) for complete code.

## Next Steps

- [Getting Started](/getting-started/quick-start) - Build your first workflow
- [Guides](/guides) - Learn advanced features
- [API Reference](/api) - Complete API docs

