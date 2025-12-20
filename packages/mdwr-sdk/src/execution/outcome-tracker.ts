/**
 * Outcome tracking - Phase 2
 * Track decision outcomes and link them to original decisions
 */

import { Execution } from "./execution";
import { DecisionOutcome, StoredDecision } from "../types";
import { MemoryClient } from "../types";

export interface OutcomeTrackingOptions {
  autoTrack?: boolean;
  timeout?: number;
  retryAttempts?: number;
}

export class OutcomeTracker {
  private memory: MemoryClient;
  private pendingOutcomes: Map<string, Promise<DecisionOutcome>> = new Map();

  constructor(memory: MemoryClient) {
    this.memory = memory;
  }

  /**
   * Record outcome for an execution
   */
  async recordOutcome(
    executionId: string,
    outcome: DecisionOutcome
  ): Promise<void> {
    // Store outcome in memory
    if ("recordOutcome" in this.memory) {
      await (this.memory as any).recordOutcome(executionId, outcome);
    }

    // Link outcome to all decisions in the execution
    const decisions = await this.memory.query({
      limit: 1000, // Get all decisions
    });

    const executionDecisions = decisions.filter(
      (d) => d.executionId === executionId
    );

    for (const decision of executionDecisions) {
      // Update decision with outcome
      await this.linkOutcomeToDecision(decision, outcome);
    }
  }

  /**
   * Track outcome asynchronously with callback
   */
  async trackOutcomeAsync(
    executionId: string,
    outcomeProvider: () => Promise<DecisionOutcome>,
    options: OutcomeTrackingOptions = {}
  ): Promise<void> {
    const { timeout = 30000, retryAttempts = 3 } = options;

    const trackPromise = this.trackWithRetry(
      executionId,
      outcomeProvider,
      retryAttempts,
      timeout
    );

    this.pendingOutcomes.set(executionId, trackPromise);

    trackPromise
      .then((outcome) => {
        this.recordOutcome(executionId, outcome);
      })
      .catch((error) => {
        console.error(`Failed to track outcome for ${executionId}:`, error);
      })
      .finally(() => {
        this.pendingOutcomes.delete(executionId);
      });
  }

  /**
   * Get outcome for an execution
   */
  async getOutcome(executionId: string): Promise<DecisionOutcome | null> {
    const decisions = await this.memory.query({
      limit: 1000,
    });

    const executionDecision = decisions.find(
      (d) => d.executionId === executionId
    );

    if (!executionDecision) {
      return null;
    }

    // In real implementation, fetch outcome from memory
    // For now, return null
    return null;
  }

  /**
   * Get outcome statistics for a workflow
   */
  async getOutcomeStats(workflowId: string): Promise<{
    total: number;
    successful: number;
    failed: number;
    successRate: number;
  }> {
    const decisions = await this.memory.query({
      workflowId,
      limit: 1000,
    });

    // In real implementation, fetch outcomes for all decisions
    // For now, return mock stats
    return {
      total: decisions.length,
      successful: Math.floor(decisions.length * 0.8),
      failed: Math.floor(decisions.length * 0.2),
      successRate: 0.8,
    };
  }

  private async trackWithRetry(
    executionId: string,
    outcomeProvider: () => Promise<DecisionOutcome>,
    retries: number,
    timeout: number
  ): Promise<DecisionOutcome> {
    for (let i = 0; i < retries; i++) {
      try {
        const outcome = await Promise.race([
          outcomeProvider(),
          new Promise<DecisionOutcome>((_, reject) =>
            setTimeout(() => reject(new Error("Timeout")), timeout)
          ),
        ]);

        return outcome;
      } catch (error) {
        if (i === retries - 1) {
          throw error;
        }
        // Wait before retry
        await new Promise((resolve) => setTimeout(resolve, 1000 * (i + 1)));
      }
    }

    throw new Error("Failed to track outcome after retries");
  }

  private async linkOutcomeToDecision(
    decision: StoredDecision,
    outcome: DecisionOutcome
  ): Promise<void> {
    // In real implementation, update decision in memory with outcome
    // This would be handled by Mem0MemoryClient.recordOutcome
  }
}

