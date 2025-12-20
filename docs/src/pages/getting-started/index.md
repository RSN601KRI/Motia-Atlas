---
layout: ../../layouts/DocsLayout.astro
title: Getting Started
description: Get started with MDWR in minutes
---

# Getting Started

Welcome to MDWR! Learn how to build explainable, replayable, and memory-aware workflows.

## What is MDWR?

MDWR (Memory-Driven Workflow Runtime) combines workflow orchestration with operational decision memory to create workflows that:

- **Remember** every decision and why it was made
- **Explain** decisions automatically (compile-time enforced)
- **Learn** from past decisions and outcomes
- **Replay** with different policies or memory-informed insights

## Quick Navigation

### [Introduction](/getting-started/introduction)
Learn about MDWR's core concepts, architecture, and how it works.

### [Installation](/getting-started/installation)
Set up MDWR on your machine with step-by-step instructions.

### [Quick Start](/getting-started/quick-start)
Build your first memory-driven workflow in 5 minutes.

## Architecture Overview

MDWR uses:
- **Motia** as the backend runtime (event-driven, long-running)
- **Mem0** as the memory layer (decision storage and similarity search)
- **Redis** for local memory storage (via Docker)

```
Developer SDK → MDWR Control Plane → Motia Runtime + Mem0/Redis
```

## Next Steps

1. **Start here**: Read the [Introduction](/getting-started/introduction) to understand MDWR
2. **Install**: Follow the [Installation](/getting-started/installation) guide
3. **Build**: Create your first workflow with [Quick Start](/getting-started/quick-start)
4. **Learn**: Explore [Guides](/guides) for advanced features
5. **Reference**: Check the [API Reference](/api) for complete documentation

## Need Help?

- Check the [Examples](/examples) for real-world workflows
- Read the [Architecture](/architecture) documentation
- Review the [API Reference](/api) for detailed API docs

