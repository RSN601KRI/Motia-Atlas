/**
 * Memory optimization - Phase 3
 * Optimize memory storage and retrieval
 */

import { MemoryClient, StoredDecision } from "../types";

export interface MemoryOptimizationOptions {
  maxAge?: number; // days
  minSimilarity?: number;
  deduplicate?: boolean;
  compress?: boolean;
}

export class MemoryOptimizer {
  /**
   * Optimize memory storage
   */
  static async optimize(
    memory: MemoryClient,
    options: MemoryOptimizationOptions = {}
  ): Promise<{
    removed: number;
    compressed: number;
    deduplicated: number;
  }> {
    const {
      maxAge = 365, // 1 year default
      minSimilarity = 0.95,
      deduplicate = true,
      compress = false,
    } = options;

    const results = {
      removed: 0,
      compressed: 0,
      deduplicated: 0,
    };

    // Get all decisions
    const decisions = await memory.query({ limit: 10000 });

    // Remove old decisions
    if (maxAge > 0) {
      const cutoffDate = new Date();
      cutoffDate.setDate(cutoffDate.getDate() - maxAge);

      const oldDecisions = decisions.filter(
        (d) => d.timestamp < cutoffDate
      );

      // In production, would remove from memory
      results.removed = oldDecisions.length;
    }

    // Deduplicate similar decisions
    if (deduplicate) {
      const deduplicated = this.deduplicateDecisions(
        decisions,
        minSimilarity
      );
      results.deduplicated = decisions.length - deduplicated.length;
    }

    // Compress memory (would compress storage in production)
    if (compress) {
      results.compressed = await this.compressMemory(memory, decisions);
    }

    return results;
  }

  /**
   * Deduplicate similar decisions
   */
  private static deduplicateDecisions(
    decisions: StoredDecision[],
    minSimilarity: number
  ): StoredDecision[] {
    const unique: StoredDecision[] = [];
    const seen = new Set<string>();

    for (const decision of decisions) {
      const key = this.getDecisionKey(decision);
      
      if (!seen.has(key)) {
        seen.add(key);
        unique.push(decision);
      } else {
        // Check if this is more recent or has better outcome
        const existing = unique.find(
          (d) => this.getDecisionKey(d) === key
        );
        
        if (existing) {
          // Keep the one with better outcome or more recent
          if (
            decision.timestamp > existing.timestamp ||
            (decision.metadata?.outcome?.success &&
              !existing.metadata?.outcome?.success)
          ) {
            const index = unique.indexOf(existing);
            unique[index] = decision;
          }
        }
      }
    }

    return unique;
  }

  /**
   * Get decision key for deduplication
   */
  private static getDecisionKey(decision: StoredDecision): string {
    return `${decision.workflowId}_${decision.stepName}_${decision.decision}_${JSON.stringify(decision.context)}`;
  }

  /**
   * Compress memory storage
   */
  private static async compressMemory(
    memory: MemoryClient,
    decisions: StoredDecision[]
  ): Promise<number> {
    // In production, would compress storage
    // For now, return count of compressible decisions
    return decisions.length;
  }

  /**
   * Analyze memory usage
   */
  static async analyze(memory: MemoryClient): Promise<{
    totalDecisions: number;
    byWorkflow: Record<string, number>;
    byStep: Record<string, number>;
    oldest: Date | null;
    newest: Date | null;
  }> {
    const decisions = await memory.query({ limit: 10000 });

    const byWorkflow: Record<string, number> = {};
    const byStep: Record<string, number> = {};
    let oldest: Date | null = null;
    let newest: Date | null = null;

    for (const decision of decisions) {
      // Count by workflow
      byWorkflow[decision.workflowId] =
        (byWorkflow[decision.workflowId] || 0) + 1;

      // Count by step
      const stepKey = `${decision.workflowId}_${decision.stepName}`;
      byStep[stepKey] = (byStep[stepKey] || 0) + 1;

      // Track dates
      if (!oldest || decision.timestamp < oldest) {
        oldest = decision.timestamp;
      }
      if (!newest || decision.timestamp > newest) {
        newest = decision.timestamp;
      }
    }

    return {
      totalDecisions: decisions.length,
      byWorkflow,
      byStep,
      oldest,
      newest,
    };
  }
}

