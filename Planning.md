# Memory-Driven Workflow Runtime (MDWR)

## Developer Design & Implementation Guide

**Primary Languages:** Python, TypeScript
**Memory Layer (v1):** Mem0
**Backend Runtime:** Motia (long-running, event-driven)

---

## 1. Purpose & Scope

This document defines the **SDK design, language strategy, interaction model, memory integration, and implementation plan** for a **Memory-Driven Workflow Runtime (MDWR)**.

MDWR combines:

* Workflow-as-a-Service (create, execute, pause, resume, replay)
* Operational Memory (why decisions were made, with outcomes)

The SDK must enable developers to implement explainable, replayable, and memory-aware workflows **in minutes**, without requiring infrastructure knowledge.

---

## 2. Core Design Principles

1. Workflow-first API
2. Explainability by default
3. Memory is implicit, not optional
4. Identical behavior across languages
5. Zero-config onboarding
6. Safe evolution via replay

---

## 3. Core Concepts (Canonical Model)

The SDK exposes **five core primitives** only:

1. Workflow – definition of steps
2. Step – executable unit with a decision
3. Execution – a single run of a workflow
4. Memory – operational decision memory (Mem0)
5. Events – execution and lifecycle signals

All language SDKs compile to the same **canonical workflow specification**.

---

## 4. High-Level Architecture

```
+-------------------+        +----------------------+
|   Frontend / UI   |        |   Developer Machine  |
|  (Vercel, etc.)   |        |  Python / TS SDK     |
+---------+---------+        +----------+-----------+
          |                               |
          | HTTP / WebSocket              | SDK Calls
          |                               |
+---------v--------------------------------v-----------+
|                MDWR Control Plane                    |
|  (API Gateway + Auth + Spec Compiler)                |
+---------+---------------------------+----------------+
          |                           |
          | Workflow Spec             | Memory Queries
          |                           |
+---------v-----------+     +---------v----------------+
|    Motia Runtime    |     |        Mem0               |
|  (Execution Engine) |     |  (Decision Memory Store) |
+---------------------+     +--------------------------+
```

---

## 5. SDK API Design

### 5.1 Workflow API (TypeScript)

```ts
import { Workflow } from "@mdwr/sdk";

const refundWorkflow = Workflow.create("refund_v1")
  .step("evaluate_risk", async (ctx) => {
    return {
      decision: "approve",
      reason: "High LTV customer and refund under threshold",
      confidence: 0.87
    };
  })
  .step("issue_refund", async (ctx) => {
    // refund logic
  });

await refundWorkflow.deploy();
```

### 5.2 Workflow API (Python)

```py
from mdwr import Workflow

refund = Workflow.create("refund_v1")

@refund.step("evaluate_risk")
def evaluate(ctx):
    return {
        "decision": "approve",
        "reason": "High LTV customer and refund under threshold",
        "confidence": 0.87
    }

@refund.step("issue_refund")
def issue(ctx):
    pass

refund.deploy()
```

---

## 6. Execution Lifecycle API

### Execute

```ts
const execution = await refundWorkflow.execute({
  input: { userId: "u123", amount: 120 }
});
```

### Pause

```ts
await execution.pause("awaiting_manual_review");
```

### Resume

```ts
await execution.resume({ approvedBy: "ops_1" });
```

### Replay

```ts
await execution.replay({
  mode: "memory-informed",
  overrides: { policyVersion: "v3" }
});
```

Replay modes:

* exact
* policy-aware
* memory-informed

---

## 7. Step Execution Contract

### Step Context (Both Languages)

```
ctx.input        // execution input
ctx.state        // workflow state
ctx.memory       // Mem0 client
ctx.execution    // metadata
ctx.emit(event)  // emit events
```

### Required Step Output

```
{
  decision: string,
  reason: string,
  confidence?: number,
  metadata?: object
}
```

Explainability is enforced at compile time.

---

## 8. Memory Layer (Mem0 Integration)

### 8.1 What Is Stored Automatically

For every step execution:

* workflow id & version
* step name
* decision
* reason
* confidence
* full context snapshot
* timestamp
* eventual outcome (async)

Developers do not manually write memory.

---

### 8.2 Memory Read API

```ts
const insights = await ctx.memory.similar({
  situation: "refund_decision",
  context: {
    amount: 120,
    userTier: "gold"
  }
});
```

Returns:

* similar historical decisions
* outcome distributions
* success/failure rates

---

## 9. Canonical Workflow Specification

All SDKs compile to this intermediate format:

```json
{
  "workflow": "refund_v1",
  "version": "1.0",
  "steps": [
    {
      "name": "evaluate_risk",
      "decision_required": true
    },
    {
      "name": "issue_refund"
    }
  ]
}
```

This guarantees language parity.

---

## 10. SDK File Structure

### TypeScript

```
mdwr-sdk/
├── workflow/
├── execution/
├── step/
├── memory/
│   └── mem0.ts
├── transport/
├── cli/
└── index.ts
```

### Python

```
mdwr/
├── workflow/
├── execution/
├── step/
├── memory/
│   └── mem0.py
├── cli/
└── __init__.py
```

---

## 11. Interaction & Setup Flow

### Developer Onboarding Flow

1. Install SDK
2. Initialize project
3. Define workflow
4. Deploy
5. Execute
6. Inspect memory & reasoning

### CLI

```
npx mdwr init
npx mdwr dev
```

or

```
pip install mdwr
mdwr init
mdwr dev
```

Local mode uses a mocked Mem0 adapter.

---

## 12. Readiness & Ease of Adoption

### Guaranteed Properties

* No infrastructure setup
* No message queues exposed
* No memory configuration required
* Local-first development

### Time-to-Value Target

* First workflow running: under 10 minutes
* Replay demonstrated: under 15 minutes

---

## 13. Implementation Phases

### Phase 1 (MVP)

* Workflow CRUD
* Execution lifecycle
* Automatic memory capture
* Mem0 similarity queries

### Phase 2

* Semantic replay
* Outcome tracking
* Memory-based branching

### Phase 3

* AI-assisted decisions
* Memory optimization
* Policy simulation

---

## 14. Summary

MDWR is a memory-driven execution platform where workflows do not just run—they learn, explain, and evolve.

The SDK design ensures:

* minimal cognitive load
* maximum correctness
* strong explainability guarantees

This document is the reference for implementation and future extensions.
