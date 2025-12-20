/**
 * Memory-based branching - Phase 2
 * Branch workflow execution based on memory insights
 */

import { StepContext, MemoryInsight } from "../types";
import { Step } from "../step/step";

export interface BranchCondition {
  memoryQuery: {
    situation: string;
    context?: Record<string, any>;
    minSimilarity?: number;
  };
  condition: (insights: MemoryInsight[]) => boolean;
  branchTo: string;
}

export class MemoryBranching {
  /**
   * Evaluate branch condition based on memory
   */
  static async evaluateBranch(
    ctx: StepContext,
    condition: BranchCondition
  ): Promise<boolean> {
    const insights = await ctx.memory.similar({
      situation: condition.memoryQuery.situation,
      context: {
        ...condition.memoryQuery.context,
        ...ctx.input,
        ...ctx.state,
      },
    });

    // Filter by similarity threshold
    const filtered = insights.filter(
      (i) =>
        i.similarity >= (condition.memoryQuery.minSimilarity || 0.7)
    );

    return condition.condition(filtered);
  }

  /**
   * Get next step based on memory branching
   */
  static async getNextStep(
    ctx: StepContext,
    currentStepName: string,
    branches: BranchCondition[],
    defaultStep: string
  ): Promise<string> {
    for (const branch of branches) {
      const shouldBranch = await this.evaluateBranch(ctx, branch);
      if (shouldBranch) {
        return branch.branchTo;
      }
    }

    return defaultStep;
  }

  /**
   * Create a branch condition helper
   */
  static createCondition(
    situation: string,
    condition: (insights: MemoryInsight[]) => boolean,
    branchTo: string,
    options?: {
      context?: Record<string, any>;
      minSimilarity?: number;
    }
  ): BranchCondition {
    return {
      memoryQuery: {
        situation,
        context: options?.context,
        minSimilarity: options?.minSimilarity,
      },
      condition,
      branchTo,
    };
  }

  /**
   * Common branch conditions
   */
  static conditions = {
    /**
     * Branch if similar successful decisions exist
     */
    hasSuccessfulPrecedent: (branchTo: string): BranchCondition => {
      return this.createCondition(
        "decision_precedent",
        (insights) => {
          return insights.some(
            (i) => i.outcome?.success === true && i.similarity >= 0.8
          );
        },
        branchTo,
        { minSimilarity: 0.8 }
      );
    },

    /**
     * Branch if similar decisions had high failure rate
     */
    hasHighFailureRate: (branchTo: string, threshold: number = 0.5): BranchCondition => {
      return this.createCondition(
        "decision_precedent",
        (insights) => {
          if (insights.length === 0) return false;
          const failures = insights.filter(
            (i) => i.outcome && !i.outcome.success
          ).length;
          return failures / insights.length >= threshold;
        },
        branchTo
      );
    },

    /**
     * Branch if confidence is low based on memory
     */
    lowConfidenceFromMemory: (branchTo: string): BranchCondition => {
      return this.createCondition(
        "decision_precedent",
        (insights) => {
          if (insights.length === 0) return true; // No precedent = low confidence
          const avgConfidence =
            insights.reduce(
              (sum, i) => sum + (i.decision.confidence || 0.5),
              0
            ) / insights.length;
          return avgConfidence < 0.6;
        },
        branchTo
      );
    },
  };
}

