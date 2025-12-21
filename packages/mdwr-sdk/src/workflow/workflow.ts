/**
 * Workflow definition and management
 */

import { Step } from "../step/step";
import { StepHandler, StepDecision, CanonicalWorkflowSpec } from "../types";
import { Execution } from "../execution/execution";
import { MotiaAdapter } from "../transport/motia";

export class Workflow {
  private id: string;
  private version: string;
  private steps: Step[] = [];
  private motiaAdapter: MotiaAdapter;

  private constructor(id: string, version: string = "1.0") {
    this.id = id;
    this.version = version;
    this.motiaAdapter = new MotiaAdapter();
  }

  /**
   * Create a new workflow
   */
  static create(id: string, version?: string): Workflow {
    return new Workflow(id, version);
  }

  /**
   * Add a step to the workflow
   * Returns the step instance for chaining middleware
   */
  step(name: string, handler: StepHandler, decisionRequired: boolean = false): Step {
    const step = new Step(name, handler, decisionRequired);
    this.steps.push(step);
    return step;
  }

  /**
   * Get workflow ID
   */
  getId(): string {
    return this.id;
  }

  /**
   * Get workflow version
   */
  getVersion(): string {
    return this.version;
  }

  /**
   * Get all steps
   */
  getSteps(): Step[] {
    return [...this.steps];
  }

  /**
   * Execute workflow with input
   */
  async execute(input: any): Promise<Execution> {
    const execution = new Execution(this, input);
    await execution.start();
    return execution;
  }

  /**
   * Deploy workflow to Motia runtime
   */
  async deploy(): Promise<void> {
    const spec = this.toCanonical();
    await this.motiaAdapter.deployWorkflow(spec);
  }

  /**
   * Convert to canonical workflow specification
   */
  toCanonical(): CanonicalWorkflowSpec {
    return {
      workflow: this.id,
      version: this.version,
      steps: this.steps.map(step => step.toCanonical()),
    };
  }

  /**
   * Get execution by ID
   */
  async getExecution(executionId: string): Promise<Execution | null> {
    return await Execution.getById(executionId, this);
  }
}

