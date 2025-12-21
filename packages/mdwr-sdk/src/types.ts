/**
 * Core types for MDWR SDK
 */

export interface StepDecision {
  decision: string;
  reason: string;
  confidence?: number;
  metadata?: Record<string, any>;
}

export interface StepContext {
  input: any;
  state: Record<string, any>;
  memory?: {
    relevant?: Array<{
      id?: string;
      memory?: string;
      data?: { memory?: string } | null;
      user_id?: string;
      categories?: string[];
      created_at?: Date;
      score?: number;
      metadata?: Record<string, any>;
    }>;
    userId?: string;
    error?: string;
  } & MemoryClient;
  execution: ExecutionMetadata;
  workflowId?: string;
  stepName?: string;
  metadata?: Record<string, any>;
  logger?: {
    debug?: (message: string, data?: any) => void;
    info?: (message: string, data?: any) => void;
    warn?: (message: string, data?: any) => void;
    error?: (message: string, data?: any) => void;
  };
  emit: (event: WorkflowEvent) => Promise<void>;
}

export interface ExecutionMetadata {
  id: string;
  workflowId: string;
  workflowVersion: string;
  status: ExecutionStatus;
  startedAt: Date;
  pausedAt?: Date;
  completedAt?: Date;
}

export type ExecutionStatus = 
  | "pending"
  | "running"
  | "paused"
  | "completed"
  | "failed";

export interface WorkflowEvent {
  topic: string;
  data: any;
  timestamp?: Date;
}

export interface StepHandler {
  (ctx: StepContext): Promise<StepDecision | void>;
}

export interface StepDefinition {
  name: string;
  handler: StepHandler;
  decisionRequired?: boolean;
}

export interface MemoryClient {
  similar(params: {
    situation: string;
    context?: Record<string, any>;
    crossWorkflow?: string[];
  }): Promise<MemoryInsight[]>;
  
  store(decision: StoredDecision): Promise<void>;
  
  query(params: {
    workflowId?: string;
    stepName?: string;
    decision?: string;
    limit?: number;
  }): Promise<StoredDecision[]>;
}

export interface MemoryInsight {
  decision: StoredDecision;
  similarity: number;
  outcome?: DecisionOutcome;
}

export interface StoredDecision {
  workflowId: string;
  workflowVersion: string;
  stepName: string;
  decision: string;
  reason: string;
  confidence?: number;
  context: Record<string, any>;
  timestamp: Date;
  executionId: string;
  metadata?: Record<string, any>;
}

export interface DecisionOutcome {
  success: boolean;
  result?: any;
  error?: string;
  recordedAt: Date;
}

export interface ReplayOptions {
  mode: "exact" | "policy-aware" | "memory-informed";
  overrides?: Record<string, any>;
}

export interface CanonicalWorkflowSpec {
  workflow: string;
  version: string;
  steps: CanonicalStep[];
}

export interface CanonicalStep {
  name: string;
  decision_required?: boolean;
  depends_on?: string[];
}

