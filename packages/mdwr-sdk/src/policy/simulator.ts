/**
 * Policy simulation - Phase 3
 * Simulate workflow execution with different policies
 */

import { Workflow } from "../workflow/workflow";
import { Execution } from "../execution/execution";
import { MemoryClient, StepDecision } from "../types";

export interface PolicySimulationOptions {
  policyVersion: string;
  overrides?: Record<string, any>;
  iterations?: number;
  useMemory?: boolean;
}

export interface SimulationResult {
  policyVersion: string;
  totalExecutions: number;
  successRate: number;
  averageConfidence: number;
  decisions: Map<string, number>; // decision -> count
  recommendations: string[];
}

export class PolicySimulator {
  /**
   * Simulate workflow with different policy
   */
  static async simulate(
    workflow: Workflow,
    testInputs: any[],
    options: PolicySimulationOptions,
    memory: MemoryClient
  ): Promise<SimulationResult> {
    const {
      policyVersion,
      overrides = {},
      iterations = testInputs.length,
      useMemory = true,
    } = options;

    const results: {
      success: boolean;
      confidence: number;
      decision: string;
    }[] = [];

    const decisionCounts = new Map<string, number>();

    // Run simulations
    for (let i = 0; i < Math.min(iterations, testInputs.length); i++) {
      const input = testInputs[i];

      // Create execution with policy overrides
      const execution = new Execution(workflow, input, undefined, memory);
      execution["state"] = {
        ...execution.getState(),
        policyVersion,
        ...overrides,
      };

      try {
        await execution.start();

        // Collect results
        const stepResults = execution.getStepResults();
        let maxConfidence = 0;
        let finalDecision = "unknown";

        for (const [stepName, decision] of stepResults.entries()) {
          if (decision.confidence !== undefined) {
            maxConfidence = Math.max(maxConfidence, decision.confidence);
          }
          finalDecision = decision.decision;
        }

        // Count decisions
        decisionCounts.set(
          finalDecision,
          (decisionCounts.get(finalDecision) || 0) + 1
        );

        // Determine success (simplified - would check outcomes in production)
        const success = maxConfidence > 0.7;

        results.push({
          success,
          confidence: maxConfidence,
          decision: finalDecision,
        });
      } catch (error) {
        results.push({
          success: false,
          confidence: 0,
          decision: "error",
        });
      }
    }

    // Calculate statistics
    const successCount = results.filter((r) => r.success).length;
    const successRate = successCount / results.length;
    const avgConfidence =
      results.reduce((sum, r) => sum + r.confidence, 0) / results.length;

    // Generate recommendations
    const recommendations = this.generateRecommendations(
      results,
      decisionCounts,
      successRate
    );

    return {
      policyVersion,
      totalExecutions: results.length,
      successRate,
      averageConfidence: avgConfidence,
      decisions: decisionCounts,
      recommendations,
    };
  }

  /**
   * Compare multiple policy versions
   */
  static async comparePolicies(
    workflow: Workflow,
    testInputs: any[],
    policies: Array<{
      version: string;
      overrides?: Record<string, any>;
    }>,
    memory: MemoryClient
  ): Promise<Map<string, SimulationResult>> {
    const results = new Map<string, SimulationResult>();

    for (const policy of policies) {
      const result = await this.simulate(
        workflow,
        testInputs,
        {
          policyVersion: policy.version,
          overrides: policy.overrides,
          iterations: testInputs.length,
        },
        memory
      );

      results.set(policy.version, result);
    }

    return results;
  }

  /**
   * Generate recommendations from simulation
   */
  private static generateRecommendations(
    results: Array<{ success: boolean; confidence: number; decision: string }>,
    decisionCounts: Map<string, number>,
    successRate: number
  ): string[] {
    const recommendations: string[] = [];

    if (successRate < 0.7) {
      recommendations.push(
        `Low success rate (${(successRate * 100).toFixed(1)}%). Consider reviewing policy logic.`
      );
    }

    const avgConfidence =
      results.reduce((sum, r) => sum + r.confidence, 0) / results.length;
    if (avgConfidence < 0.6) {
      recommendations.push(
        `Low average confidence (${avgConfidence.toFixed(2)}). Consider adding more decision criteria.`
      );
    }

    // Check decision distribution
    const total = Array.from(decisionCounts.values()).reduce(
      (sum, count) => sum + count,
      0
    );
    const mostCommon = Array.from(decisionCounts.entries()).sort(
      (a, b) => b[1] - a[1]
    )[0];

    if (mostCommon && mostCommon[1] / total > 0.9) {
      recommendations.push(
        `Policy may be too restrictive. ${(mostCommon[1] / total * 100).toFixed(1)}% of decisions result in "${mostCommon[0]}".`
      );
    }

    return recommendations;
  }

  /**
   * Find optimal policy parameters
   */
  static async optimizePolicy(
    workflow: Workflow,
    testInputs: any[],
    parameterSpace: Record<string, any[]>,
    memory: MemoryClient
  ): Promise<{
    bestPolicy: Record<string, any>;
    bestResult: SimulationResult;
  }> {
    // Generate all policy combinations
    const policies = this.generatePolicyCombinations(parameterSpace);

    const results = await this.comparePolicies(
      workflow,
      testInputs,
      policies.map((p, i) => ({
        version: `optimization_${i}`,
        overrides: p,
      })),
      memory
    );

    // Find best policy
    let bestVersion = "";
    let bestScore = -1;

    for (const [version, result] of results.entries()) {
      const score = result.successRate * 0.6 + result.averageConfidence * 0.4;
      if (score > bestScore) {
        bestScore = score;
        bestVersion = version;
      }
    }

    const bestResult = results.get(bestVersion)!;
    const bestPolicy = policies.find(
      (_, i) => `optimization_${i}` === bestVersion
    ) || {};

    return {
      bestPolicy,
      bestResult,
    };
  }

  /**
   * Generate all combinations of policy parameters
   */
  private static generatePolicyCombinations(
    parameterSpace: Record<string, any[]>
  ): Array<Record<string, any>> {
    const keys = Object.keys(parameterSpace);
    const combinations: Array<Record<string, any>> = [];

    function generate(index: number, current: Record<string, any>) {
      if (index === keys.length) {
        combinations.push({ ...current });
        return;
      }

      const key = keys[index];
      const values = parameterSpace[key];

      for (const value of values) {
        current[key] = value;
        generate(index + 1, current);
      }
    }

    generate(0, {});
    return combinations;
  }
}

