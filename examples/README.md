# MDWR Examples

This directory contains comprehensive examples demonstrating MDWR workflows for various use cases.

## Quick Start

1. **Deploy a workflow:**
   ```bash
   npx ts-node scripts/deploy.ts
   ```

2. **Execute a workflow:**
   ```bash
   npx ts-node scripts/execute.ts <workflow_name>
   ```

3. **View in Motia Workbench:**
   - Start Motia: `cd motia-atlas && npm run dev`
   - Open: `http://localhost:3000`

## Example Workflows

### 1. Basic Workflow (`basic-workflow.ts` / `basic-workflow.py`)
**Best for:** Learning MDWR fundamentals

- Simple 3-step workflow
- No memory integration
- Demonstrates basic step chaining
- Shows decision structure

### 2. Refund Workflow (`refund-workflow.ts` / `refund-workflow.py`)
**Best for:** Understanding memory integration

- Risk evaluation with memory queries
- Conditional step execution
- Memory-informed decision making
- Real-world e-commerce use case

### 3. Approval Workflow (`approval-workflow.ts` / `approval-workflow.py`)
**Best for:** Multi-level approvals and branching

- Multi-step approval chain
- Conditional branching based on decisions
- Memory-based approval thresholds
- Demonstrates workflow state management

### 4. Order Processing (`order-processing.ts` / `order-processing.py`)
**Best for:** E-commerce and fulfillment workflows

- Inventory check
- Payment processing
- Shipping calculation
- Order fulfillment with memory

### 5. Content Moderation (`content-moderation.ts` / `content-moderation.py`)
**Best for:** AI/ML decision workflows

- Content analysis
- Risk scoring
- Automated moderation decisions
- Memory-based pattern learning

### 6. Loan Application (`loan-application.ts` / `loan-application.py`)
**Best for:** Financial workflows with complex logic

- Credit check
- Risk assessment
- Approval/rejection logic
- Historical decision learning

### 7. Replay Examples (`replay-examples.ts` / `replay-examples.py`)
**Best for:** Understanding workflow replay

- Exact replay
- Policy-aware replay
- Memory-informed replay
- Comparing replay modes

## Integration Patterns

### Pattern 1: Simple Decision Workflow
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

### Pattern 2: Memory-Informed Decision
```typescript
.step("decide", async (ctx) => {
  const insights = await ctx.memory.similar({
    situation: "my_decision",
    context: ctx.input
  });
  
  // Use insights to inform decision
  return { decision, reason, confidence };
}, true)
```

### Pattern 3: Conditional Execution
```typescript
.step("next", async (ctx) => {
  if (ctx.state.previous?.decision !== "approve") {
    return { decision: "skip", reason: "...", confidence: 1.0 };
  }
  // Continue execution
}, true)
```

### Pattern 4: Multi-Step Chain
```typescript
const workflow = Workflow.create("chain")
  .step("step1", handler1, true)
  .step("step2", handler2, true)
  .step("step3", handler3, true);
```

## Running Examples

### TypeScript
```bash
# Deploy all workflows
npx ts-node scripts/deploy.ts

# Execute specific workflow
npx ts-node scripts/execute.ts refund_v1
```

### Python
```bash
# Run workflow directly
python examples/refund-workflow.py

# Or import and use
python -c "from examples.refund_workflow import refund; import asyncio; asyncio.run(refund.deploy())"
```

## Next Steps

1. **Start with:** `basic-workflow.ts` - Learn fundamentals
2. **Then try:** `refund-workflow.ts` - See memory in action
3. **Explore:** Other examples based on your use case
4. **Customize:** Copy an example and modify for your needs

## Need Help?

- Check [README.md](../README.md) for setup instructions
- Review [Planning.md](../Planning.md) for design details
- See workflow code comments for inline documentation

