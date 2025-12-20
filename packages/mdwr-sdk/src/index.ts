/**
 * MDWR SDK - Main entry point
 * Memory-Driven Workflow Runtime SDK
 */

export { Workflow } from "./workflow/workflow";
export { Execution } from "./execution/execution";
export { Step } from "./step/step";
export { Mem0MemoryClient, MockMemoryClient } from "./memory/mem0";
export { MotiaAdapter } from "./transport/motia";

// Phase 2 features
export { SemanticReplay } from "./execution/semantic-replay";
export { OutcomeTracker } from "./execution/outcome-tracker";
export { MemoryBranching } from "./workflow/memory-branching";
export { AnomalyDetector } from "./execution/anomaly-detector";

// Phase 3 features
export { AIDecisionAssistant } from "./ai/decision-assistant";
export { MemoryOptimizer } from "./memory/optimizer";
export { PolicySimulator } from "./policy/simulator";

// Re-export types
export type {
  StepDecision,
  StepContext,
  ExecutionMetadata,
  ExecutionStatus,
  WorkflowEvent,
  StepHandler,
  StepDefinition,
  MemoryClient,
  MemoryInsight,
  StoredDecision,
  DecisionOutcome,
  ReplayOptions,
  CanonicalWorkflowSpec,
  CanonicalStep,
} from "./types";

// Default export
export default {
  Workflow,
  Execution,
  Step,
  Mem0MemoryClient,
  MockMemoryClient,
  // Phase 2
  SemanticReplay,
  OutcomeTracker,
  MemoryBranching,
  AnomalyDetector,
  // Phase 3
  AIDecisionAssistant,
  MemoryOptimizer,
  PolicySimulator,
};

