/**
 * Enhanced execution with Phase 2/3 features
 */

import { Execution } from "./execution";
import { OutcomeTracker } from "./outcome-tracker";
import { AnomalyDetector } from "./anomaly-detector";
import { StepDecision } from "../types";

export class EnhancedExecution extends Execution {
  private outcomeTracker: OutcomeTracker;
  private anomalyDetections: Array<{
    stepName: string;
    result: any;
  }> = [];

  constructor(
    workflow: any,
    input: any,
    executionId?: string,
    memoryClient?: any
  ) {
    super(workflow, input, executionId, memoryClient);
    this.outcomeTracker = new OutcomeTracker(this["memoryClient"]);
  }

  /**
   * Execute with anomaly detection
   */
  async start(): Promise<void> {
    await super.start();

    // Detect anomalies in decisions
    const stepResults = this.getStepResults();
    const metadata = this.getMetadata();

    for (const [stepName, decision] of stepResults.entries()) {
      const anomaly = await AnomalyDetector.detectAnomaly(
        decision,
        {
          workflowId: metadata.workflowId,
          stepName,
          input: this["input"],
          state: this.getState(),
        },
        this["memoryClient"]
      );

      if (anomaly.isAnomaly) {
        this.anomalyDetections.push({
          stepName,
          result: anomaly,
        });

        // Emit anomaly event
        await this["motiaAdapter"].emitEvent({
          topic: "mdwr.anomaly.detected",
          data: {
            executionId: this.getId(),
            stepName,
            anomaly,
          },
        });
      }
    }
  }

  /**
   * Record outcome for this execution
   */
  async recordOutcome(outcome: {
    success: boolean;
    result?: any;
    error?: string;
  }): Promise<void> {
    await this.outcomeTracker.recordOutcome(this.getId(), {
      success: outcome.success,
      result: outcome.result,
      error: outcome.error,
      recordedAt: new Date(),
    });
  }

  /**
   * Get anomaly detections
   */
  getAnomalies(): Array<{ stepName: string; result: any }> {
    return [...this.anomalyDetections];
  }

  /**
   * Get outcome statistics
   */
  async getOutcomeStats(): Promise<{
    total: number;
    successful: number;
    failed: number;
    successRate: number;
  }> {
    return await this.outcomeTracker.getOutcomeStats(
      this.getMetadata().workflowId
    );
  }
}

