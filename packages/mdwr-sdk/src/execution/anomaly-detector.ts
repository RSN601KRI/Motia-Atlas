/**
 * Decision anomaly detection - Phase 2
 * Detect when decisions deviate from historical patterns
 */

import { StepDecision, MemoryInsight, StoredDecision } from "../types";
import { MemoryClient } from "../types";

export interface AnomalyDetectionResult {
  isAnomaly: boolean;
  severity: "low" | "medium" | "high";
  reasons: string[];
  recommendations: string[];
}

export class AnomalyDetector {
  /**
   * Detect anomalies in a decision
   */
  static async detectAnomaly(
    decision: StepDecision,
    context: {
      workflowId: string;
      stepName: string;
      input: any;
      state: Record<string, any>;
    },
    memory: MemoryClient
  ): Promise<AnomalyDetectionResult> {
    const anomalies: string[] = [];
    const recommendations: string[] = [];
    let severity: "low" | "medium" | "high" = "low";

    // Get historical decisions for comparison
    const insights = await memory.similar({
      situation: `${context.workflowId}_${context.stepName}`,
      context: {
        ...context.input,
        ...context.state,
      },
    });

    if (insights.length === 0) {
      return {
        isAnomaly: false,
        severity: "low",
        reasons: ["No historical data for comparison"],
        recommendations: ["Monitor this decision closely"],
      };
    }

    // Check confidence anomaly
    const avgConfidence =
      insights.reduce(
        (sum, i) => sum + (i.decision.confidence || 0.5),
        0
      ) / insights.length;

    if (decision.confidence !== undefined) {
      const confidenceDiff = Math.abs(
        decision.confidence - avgConfidence
      );

      if (confidenceDiff > 0.3) {
        anomalies.push(
          `Confidence ${decision.confidence} deviates significantly from average ${avgConfidence.toFixed(2)}`
        );
        severity = confidenceDiff > 0.5 ? "high" : "medium";
        recommendations.push(
          "Review decision logic and consider manual review"
        );
      }
    }

    // Check decision pattern anomaly
    const decisionCounts = new Map<string, number>();
    insights.forEach((i) => {
      const count = decisionCounts.get(i.decision.decision) || 0;
      decisionCounts.set(i.decision.decision, count + 1);
    });

    const mostCommonDecision = Array.from(decisionCounts.entries()).sort(
      (a, b) => b[1] - a[1]
    )[0]?.[0];

    if (mostCommonDecision && decision.decision !== mostCommonDecision) {
      const commonRatio = decisionCounts.get(mostCommonDecision)! / insights.length;
      
      if (commonRatio > 0.7) {
        // Most decisions (>70%) were different
        anomalies.push(
          `Decision "${decision.decision}" is unusual. Most similar cases (${(commonRatio * 100).toFixed(0)}%) resulted in "${mostCommonDecision}"`
        );
        severity = commonRatio > 0.9 ? "high" : "medium";
        recommendations.push(
          "Verify decision is correct and consider escalation"
        );
      }
    }

    // Check outcome pattern anomaly
    const successfulOutcomes = insights.filter(
      (i) => i.outcome?.success === true
    ).length;
    const successRate = successfulOutcomes / insights.length;

    if (successRate > 0.8 && decision.decision !== mostCommonDecision) {
      anomalies.push(
        `Decision deviates from pattern with ${(successRate * 100).toFixed(0)}% success rate`
      );
      if (severity === "low") severity = "medium";
    }

    // Check context similarity anomaly
    const avgSimilarity =
      insights.reduce((sum, i) => sum + i.similarity, 0) / insights.length;

    if (avgSimilarity < 0.5) {
      anomalies.push(
        `Low similarity (${avgSimilarity.toFixed(2)}) to historical cases suggests unusual context`
      );
      if (severity === "low") severity = "medium";
      recommendations.push("Review input data for anomalies");
    }

    return {
      isAnomaly: anomalies.length > 0,
      severity,
      reasons: anomalies,
      recommendations: recommendations.length > 0 
        ? recommendations 
        : ["Decision appears normal"],
    };
  }

  /**
   * Monitor execution for anomalies
   */
  static async monitorExecution(
    executionId: string,
    decisions: Map<string, StepDecision>,
    context: {
      workflowId: string;
      input: any;
      state: Record<string, any>;
    },
    memory: MemoryClient
  ): Promise<AnomalyDetectionResult[]> {
    const results: AnomalyDetectionResult[] = [];

    for (const [stepName, decision] of decisions.entries()) {
      const result = await this.detectAnomaly(
        decision,
        {
          workflowId: context.workflowId,
          stepName,
          input: context.input,
          state: context.state,
        },
        memory
      );

      results.push(result);
    }

    return results;
  }
}

