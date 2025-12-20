/**
 * Step definition and execution
 */

import { StepDefinition, StepHandler, StepContext, StepDecision } from "../types";
import { z } from "zod";

// Schema to enforce explainability
const StepDecisionSchema = z.object({
  decision: z.string(),
  reason: z.string(),
  confidence: z.number().min(0).max(1).optional(),
  metadata: z.record(z.any()).optional(),
});

export class Step {
  private definition: StepDefinition;

  constructor(name: string, handler: StepHandler, decisionRequired: boolean = false) {
    this.definition = {
      name,
      handler,
      decisionRequired,
    };
  }

  getName(): string {
    return this.definition.name;
  }

  getHandler(): StepHandler {
    return this.definition.handler;
  }

  isDecisionRequired(): boolean {
    return this.definition.decisionRequired || false;
  }

  /**
   * Execute step with context
   */
  async execute(ctx: StepContext): Promise<StepDecision | void> {
    const result = await this.definition.handler(ctx);

    // If decision is required, validate the output
    if (this.definition.decisionRequired) {
      if (!result) {
        throw new Error(
          `Step "${this.definition.name}" requires a decision but returned undefined`
        );
      }

      // Validate decision structure
      try {
        StepDecisionSchema.parse(result);
      } catch (error) {
        throw new Error(
          `Step "${this.definition.name}" must return {decision, reason, confidence?, metadata?}`
        );
      }
    }

    return result;
  }

  /**
   * Convert to canonical format
   */
  toCanonical() {
    return {
      name: this.definition.name,
      decision_required: this.definition.decisionRequired || false,
    };
  }
}

