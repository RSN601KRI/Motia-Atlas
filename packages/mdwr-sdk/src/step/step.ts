/**
 * Step definition and execution
 */

import { StepDefinition, StepHandler, StepContext, StepDecision } from "../types";
import { z } from "zod";
import type { Middleware } from "../middleware/types";
import { composeMiddleware } from "../middleware/compose";

// Schema to enforce explainability
const StepDecisionSchema = z.object({
  decision: z.string(),
  reason: z.string(),
  confidence: z.number().min(0).max(1).optional(),
  metadata: z.record(z.any()).optional(),
});

export class Step {
  private definition: StepDefinition;
  private middlewares: Middleware[] = [];

  constructor(name: string, handler: StepHandler, decisionRequired: boolean = false) {
    this.definition = {
      name,
      handler,
      decisionRequired,
    };
  }

  /**
   * Add middleware to this step
   */
  use(...middlewares: Middleware[]): this {
    this.middlewares.push(...middlewares);
    return this;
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
    // Enhance context with step name
    const enhancedCtx: StepContext = {
      ...ctx,
      stepName: this.definition.name,
    };

    // Create the handler function
    const handlerFn = async (): Promise<StepDecision | void> => {
      const result = await this.definition.handler(enhancedCtx);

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
    };

    // Apply middleware if any
    if (this.middlewares.length > 0) {
      const middlewareChain = composeMiddleware(this.middlewares);
      return await middlewareChain(enhancedCtx, handlerFn);
    }

    // Execute without middleware
    return await handlerFn();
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

