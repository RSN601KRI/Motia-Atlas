/**
 * Mem0 integration for MDWR
 * Provides automatic memory storage and similarity queries
 */

import { MemoryClient, StoredDecision, MemoryInsight, DecisionOutcome } from "../types";

export class Mem0MemoryClient implements MemoryClient {
  private mem0: any; // Mem0 client
  private collectionName: string;

  constructor(mem0Client: any, collectionName: string = "mdwr_decisions") {
    this.mem0 = mem0Client;
    this.collectionName = collectionName;
  }

  /**
   * Store a decision in memory
   */
  async store(decision: StoredDecision): Promise<void> {
    const memoryEntry = {
      workflow_id: decision.workflowId,
      workflow_version: decision.workflowVersion,
      step_name: decision.stepName,
      decision: decision.decision,
      reason: decision.reason,
      confidence: decision.confidence,
      context: JSON.stringify(decision.context),
      timestamp: decision.timestamp.toISOString(),
      execution_id: decision.executionId,
      metadata: decision.metadata ? JSON.stringify(decision.metadata) : null,
    };

    // Store in Mem0
    await this.mem0.add({
      collection: this.collectionName,
      memories: [
        {
          user_id: decision.executionId,
          memory: this.formatMemoryText(decision),
          metadata: memoryEntry,
        },
      ],
    });
  }

  /**
   * Find similar historical decisions
   */
  async similar(params: {
    situation: string;
    context?: Record<string, any>;
    crossWorkflow?: string[];
  }): Promise<MemoryInsight[]> {
    const query = this.buildSimilarityQuery(params);
    
    const results = await this.mem0.search({
      collection: this.collectionName,
      query: query,
      limit: 10,
    });

    return results.map((result: any) => ({
      decision: this.parseStoredDecision(result.metadata),
      similarity: result.score || 0,
      outcome: result.outcome ? this.parseOutcome(result.outcome) : undefined,
    }));
  }

  /**
   * Query stored decisions
   */
  async query(params: {
    workflowId?: string;
    stepName?: string;
    decision?: string;
    limit?: number;
  }): Promise<StoredDecision[]> {
    const filter: any = {};
    if (params.workflowId) filter.workflow_id = params.workflowId;
    if (params.stepName) filter.step_name = params.stepName;
    if (params.decision) filter.decision = params.decision;

    const results = await this.mem0.get_all({
      collection: this.collectionName,
      filters: filter,
      limit: params.limit || 100,
    });

    return results.map((r: any) => this.parseStoredDecision(r.metadata));
  }

  /**
   * Record outcome for a decision
   */
  async recordOutcome(executionId: string, outcome: DecisionOutcome): Promise<void> {
    // Update memory with outcome
    const decisions = await this.query({});
    const relevantDecision = decisions.find(d => d.executionId === executionId);
    
    if (relevantDecision) {
      await this.mem0.update({
        collection: this.collectionName,
        memory_id: executionId,
        updates: {
          outcome: JSON.stringify(outcome),
        },
      });
    }
  }

  private formatMemoryText(decision: StoredDecision): string {
    return `Workflow: ${decision.workflowId} v${decision.workflowVersion}, Step: ${decision.stepName}, Decision: ${decision.decision}, Reason: ${decision.reason}, Confidence: ${decision.confidence || "N/A"}, Context: ${JSON.stringify(decision.context)}`;
  }

  private buildSimilarityQuery(params: {
    situation: string;
    context?: Record<string, any>;
    crossWorkflow?: string[];
  }): string {
    let query = `Situation: ${params.situation}`;
    
    if (params.context) {
      query += `, Context: ${JSON.stringify(params.context)}`;
    }
    
    return query;
  }

  private parseStoredDecision(metadata: any): StoredDecision {
    return {
      workflowId: metadata.workflow_id,
      workflowVersion: metadata.workflow_version,
      stepName: metadata.step_name,
      decision: metadata.decision,
      reason: metadata.reason,
      confidence: metadata.confidence,
      context: JSON.parse(metadata.context || "{}"),
      timestamp: new Date(metadata.timestamp),
      executionId: metadata.execution_id,
      metadata: metadata.metadata ? JSON.parse(metadata.metadata) : undefined,
    };
  }

  private parseOutcome(outcomeStr: string): DecisionOutcome {
    return JSON.parse(outcomeStr);
  }
}

/**
 * Mock memory client for local development
 */
export class MockMemoryClient implements MemoryClient {
  private storage: StoredDecision[] = [];

  async store(decision: StoredDecision): Promise<void> {
    this.storage.push(decision);
  }

  async similar(params: {
    situation: string;
    context?: Record<string, any>;
    crossWorkflow?: string[];
  }): Promise<MemoryInsight[]> {
    // Simple similarity based on situation and context keys
    return this.storage
      .filter(d => {
        if (params.crossWorkflow && !params.crossWorkflow.includes(d.workflowId)) {
          return false;
        }
        return true;
      })
      .map(d => ({
        decision: d,
        similarity: 0.7, // Mock similarity
      }))
      .slice(0, 10);
  }

  async query(params: {
    workflowId?: string;
    stepName?: string;
    decision?: string;
    limit?: number;
  }): Promise<StoredDecision[]> {
    return this.storage
      .filter(d => {
        if (params.workflowId && d.workflowId !== params.workflowId) return false;
        if (params.stepName && d.stepName !== params.stepName) return false;
        if (params.decision && d.decision !== params.decision) return false;
        return true;
      })
      .slice(0, params.limit || 100);
  }
}

