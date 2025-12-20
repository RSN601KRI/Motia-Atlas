/**
 * Semantic replay - Phase 2
 * Advanced replay using semantic similarity and historical patterns
 */

import { Execution } from "./execution";
import { MemoryInsight, StoredDecision } from "../types";
import { MemoryClient } from "../types";

export interface SemanticReplayOptions {
  similarityThreshold?: number;
  useOutcomes?: boolean;
  maxInsights?: number;
  policyOverrides?: Record<string, any>;
}

export class SemanticReplay {
  /**
   * Perform semantic replay with improved similarity matching
   */
  static async replay(
    execution: Execution,
    options: SemanticReplayOptions = {}
  ): Promise<Execution> {
    const {
      similarityThreshold = 0.7,
      useOutcomes = true,
      maxInsights = 5,
      policyOverrides = {},
    } = options;

    const workflow = execution["workflow"];
    const input = execution["input"];
    const state = execution.getState();
    const memory = execution["memoryClient"];

    // Build semantic context from original execution
    const semanticContext = await this.buildSemanticContext(
      execution,
      memory
    );

    // For each step, find semantically similar decisions
    const steps = workflow.getSteps();
    const newState = { ...state };

    for (const step of steps) {
      if (step.isDecisionRequired()) {
        const stepContext = {
          workflowId: workflow.getId(),
          stepName: step.getName(),
          input,
          currentState: newState,
        };

        // Find similar decisions with semantic matching
        const insights = await this.findSemanticSimilar(
          memory,
          stepContext,
          similarityThreshold,
          useOutcomes,
          maxInsights
        );

        // Apply semantic insights to state
        if (insights.length > 0) {
          const bestInsight = this.selectBestInsight(insights, useOutcomes);
          
          // Merge semantic decision into state
          newState[`${step.getName()}_semantic`] = {
            decision: bestInsight.decision.decision,
            reason: `Semantically similar to: ${bestInsight.decision.reason}`,
            confidence: this.adjustConfidence(
              bestInsight.decision.confidence || 0.8,
              bestInsight.similarity,
              bestInsight.outcome
            ),
            similarity: bestInsight.similarity,
            sourceExecution: bestInsight.decision.executionId,
          };
        }
      }
    }

    // Apply policy overrides
    Object.assign(newState, policyOverrides);

    // Create new execution with semantic state
    const ExecutionClass = execution.constructor as typeof Execution;
    const newExecution = new ExecutionClass(
      workflow,
      input,
      undefined,
      memory
    );
    newExecution["state"] = newState;
    await newExecution.start();

    return newExecution;
  }

  /**
   * Build semantic context from execution history
   */
  private static async buildSemanticContext(
    execution: Execution,
    memory: MemoryClient
  ): Promise<Record<string, any>> {
    const metadata = execution.getMetadata();
    const state = execution.getState();

    // Query for similar executions
    const similarExecutions = await memory.query({
      workflowId: metadata.workflowId,
      limit: 10,
    });

    return {
      executionId: metadata.id,
      workflowId: metadata.workflowId,
      input: execution["input"],
      state,
      similarCount: similarExecutions.length,
    };
  }

  /**
   * Find semantically similar decisions
   */
  private static async findSemanticSimilar(
    memory: MemoryClient,
    context: {
      workflowId: string;
      stepName: string;
      input: any;
      currentState: Record<string, any>;
    },
    threshold: number,
    useOutcomes: boolean,
    maxInsights: number
  ): Promise<MemoryInsight[]> {
    // Build semantic query
    const situation = `${context.workflowId}_${context.stepName}`;
    const semanticContext = {
      ...context.input,
      ...context.currentState,
      step: context.stepName,
    };

    const insights = await memory.similar({
      situation,
      context: semanticContext,
    });

    // Filter by similarity threshold
    const filtered = insights.filter(
      (i) => i.similarity >= threshold
    );

    // Sort by similarity and outcome success (if enabled)
    const sorted = filtered.sort((a, b) => {
      let scoreA = a.similarity;
      let scoreB = b.similarity;

      if (useOutcomes) {
        if (a.outcome?.success) scoreA += 0.2;
        if (b.outcome?.success) scoreB += 0.2;
        if (a.outcome && !a.outcome.success) scoreA -= 0.1;
        if (b.outcome && !b.outcome.success) scoreB -= 0.1;
      }

      return scoreB - scoreA;
    });

    return sorted.slice(0, maxInsights);
  }

  /**
   * Select best insight based on similarity and outcomes
   */
  private static selectBestInsight(
    insights: MemoryInsight[],
    useOutcomes: boolean
  ): MemoryInsight {
    if (insights.length === 0) {
      throw new Error("No insights available");
    }

    // If outcomes are enabled, prefer successful outcomes
    if (useOutcomes) {
      const successful = insights.filter(
        (i) => i.outcome?.success === true
      );
      if (successful.length > 0) {
        return successful[0];
      }
    }

    // Otherwise, return highest similarity
    return insights[0];
  }

  /**
   * Adjust confidence based on similarity and outcome
   */
  private static adjustConfidence(
    baseConfidence: number,
    similarity: number,
    outcome?: { success: boolean }
  ): number {
    let adjusted = baseConfidence;

    // Adjust based on similarity
    adjusted = adjusted * similarity;

    // Adjust based on outcome
    if (outcome) {
      if (outcome.success) {
        adjusted = Math.min(0.95, adjusted + 0.1);
      } else {
        adjusted = Math.max(0.1, adjusted - 0.2);
      }
    }

    return Math.max(0, Math.min(1, adjusted));
  }
}

