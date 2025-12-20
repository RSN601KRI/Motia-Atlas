/**
 * Workflow execution lifecycle
 */

import { Workflow } from "../workflow/workflow";
import { StepContext, StepDecision, ExecutionMetadata, ExecutionStatus, ReplayOptions } from "../types";
import { Step } from "../step/step";
import { Mem0MemoryClient, MockMemoryClient } from "../memory/mem0";
import { MotiaAdapter } from "../transport/motia";
import { v4 as uuidv4 } from "uuid";

export class Execution {
  private id: string;
  private workflow: Workflow;
  private input: any;
  private state: Record<string, any> = {};
  private metadata: ExecutionMetadata;
  private memoryClient: Mem0MemoryClient | MockMemoryClient;
  private motiaAdapter: MotiaAdapter;
  private currentStepIndex: number = 0;
  private stepResults: Map<string, StepDecision> = new Map();

  private constructor(
    workflow: Workflow,
    input: any,
    executionId?: string,
    memoryClient?: Mem0MemoryClient | MockMemoryClient
  ) {
    this.id = executionId || uuidv4();
    this.workflow = workflow;
    this.input = input;
    this.memoryClient = memoryClient || new MockMemoryClient();
    this.motiaAdapter = new MotiaAdapter();

    this.metadata = {
      id: this.id,
      workflowId: workflow.getId(),
      workflowVersion: workflow.getVersion(),
      status: "pending",
      startedAt: new Date(),
    };
  }

  /**
   * Create and start a new execution
   */
  static async create(workflow: Workflow, input: any): Promise<Execution> {
    const execution = new Execution(workflow, input);
    await execution.start();
    return execution;
  }

  /**
   * Get execution by ID
   */
  static async getById(executionId: string, workflow: Workflow): Promise<Execution | null> {
    // In real implementation, fetch from Motia/MDWR control plane
    // For now, return null (would need persistence layer)
    return null;
  }

  /**
   * Start execution
   */
  async start(): Promise<void> {
    this.metadata.status = "running";
    
    const steps = this.workflow.getSteps();
    
    for (let i = 0; i < steps.length; i++) {
      this.currentStepIndex = i;
      const step = steps[i];
      
      try {
        const result = await this.executeStep(step);
        if (result) {
          this.stepResults.set(step.getName(), result);
        }
      } catch (error) {
        this.metadata.status = "failed";
        throw error;
      }
    }

    this.metadata.status = "completed";
    this.metadata.completedAt = new Date();
  }

  /**
   * Execute a single step
   */
  private async executeStep(step: Step): Promise<StepDecision | void> {
    const ctx: StepContext = {
      input: this.input,
      state: this.state,
      memory: this.memoryClient,
      execution: this.metadata,
      emit: async (event) => {
        await this.motiaAdapter.emitEvent(event);
      },
    };

    const result = await step.execute(ctx);

    // Automatically store decision in memory
    if (result && step.isDecisionRequired()) {
      await this.memoryClient.store({
        workflowId: this.workflow.getId(),
        workflowVersion: this.workflow.getVersion(),
        stepName: step.getName(),
        decision: result.decision,
        reason: result.reason,
        confidence: result.confidence,
        context: {
          input: this.input,
          state: this.state,
          stepResults: Object.fromEntries(this.stepResults),
        },
        timestamp: new Date(),
        executionId: this.id,
        metadata: result.metadata,
      });
    }

    // Update state with step result
    this.state[step.getName()] = result;

    return result;
  }

  /**
   * Pause execution
   */
  async pause(reason: string): Promise<void> {
    if (this.metadata.status !== "running") {
      throw new Error(`Cannot pause execution in status: ${this.metadata.status}`);
    }

    this.metadata.status = "paused";
    this.metadata.pausedAt = new Date();
    
    await this.motiaAdapter.pauseExecution(this.id, reason);
  }

  /**
   * Resume execution
   */
  async resume(resumeData?: Record<string, any>): Promise<void> {
    if (this.metadata.status !== "paused") {
      throw new Error(`Cannot resume execution in status: ${this.metadata.status}`);
    }

    this.metadata.status = "running";
    
    // Merge resume data into state
    if (resumeData) {
      Object.assign(this.state, resumeData);
    }

    // Continue from current step
    const steps = this.workflow.getSteps();
    for (let i = this.currentStepIndex; i < steps.length; i++) {
      this.currentStepIndex = i;
      const step = steps[i];
      
      try {
        const result = await this.executeStep(step);
        if (result) {
          this.stepResults.set(step.getName(), result);
        }
      } catch (error) {
        this.metadata.status = "failed";
        throw error;
      }
    }

    this.metadata.status = "completed";
    this.metadata.completedAt = new Date();
  }

  /**
   * Replay execution with different modes
   * Enhanced with Phase 2 semantic replay
   */
  async replay(options: ReplayOptions): Promise<Execution> {
    let newInput = this.input;
    let newState = { ...this.state };

    if (options.mode === "exact") {
      // Use exact same input
      newInput = this.input;
    } else if (options.mode === "policy-aware") {
      // Apply policy overrides
      if (options.overrides) {
        newState = { ...newState, ...options.overrides };
      }
    } else if (options.mode === "memory-informed") {
      // Use semantic replay for better matching
      const { SemanticReplay } = await import("./semantic-replay");
      const semanticExecution = await SemanticReplay.replay(this, {
        useOutcomes: true,
        policyOverrides: options.overrides,
      });
      return semanticExecution;
    }

    // Create new execution with modified input/state
    const newExecution = new Execution(this.workflow, newInput, undefined, this.memoryClient);
    newExecution.state = newState;
    await newExecution.start();
    
    return newExecution;
  }

  /**
   * Get execution ID
   */
  getId(): string {
    return this.id;
  }

  /**
   * Get execution metadata
   */
  getMetadata(): ExecutionMetadata {
    return { ...this.metadata };
  }

  /**
   * Get execution state
   */
  getState(): Record<string, any> {
    return { ...this.state };
  }

  /**
   * Get step results
   */
  getStepResults(): Map<string, StepDecision> {
    return new Map(this.stepResults);
  }
}

