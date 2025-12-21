/**
 * Mem0 integration for MDWR
 * Provides automatic memory storage and similarity queries
 */

import { MemoryClient, StoredDecision, MemoryInsight, DecisionOutcome } from "../types";

export class Mem0MemoryClient implements MemoryClient {
  private mem0: any; // Mem0 client
  private collectionName: string;
  private apiKey?: string;

  constructor(mem0Client?: any, collectionName: string = "mdwr_decisions") {
    this.mem0 = mem0Client;
    this.collectionName = collectionName;
    this.apiKey = process.env.MEM0_API_KEY;
  }

  /**
   * Check if Mem0 is configured
   */
  isConfigured(): boolean {
    return !!this.apiKey && !!this.mem0;
  }

  /**
   * Search for memories (for middleware compatibility)
   */
  async search(params: {
    query: string;
    userId: string;
    limit?: number;
    metadata?: Record<string, any>;
  }): Promise<Array<{
    id?: string;
    memory?: string;
    data?: { memory?: string } | null;
    user_id?: string;
    categories?: string[];
    created_at?: Date;
    score?: number;
    metadata?: Record<string, any>;
  }>> {
    if (!this.mem0) {
      return [];
    }

    try {
      const results = await this.mem0.search({
        query: params.query,
        filters: {
          user_id: params.userId,
          ...params.metadata,
        },
        limit: params.limit || 5,
      });

      return results.map((result: any) => ({
        id: result.id,
        memory: result.memory || result.data?.memory,
        data: result.data,
        user_id: result.user_id,
        categories: result.categories,
        created_at: result.created_at ? new Date(result.created_at) : undefined,
        score: result.score,
        metadata: result.metadata,
      }));
    } catch (error) {
      console.error('Error searching memories:', error);
      return [];
    }
  }

  /**
   * Store a decision in memory (MemoryClient interface)
   */
  async store(decision: StoredDecision): Promise<void> {
    await this.storeDecision(decision);
  }

  /**
   * Store a decision in memory (enhanced interface for middleware)
   */
  async storeDecision(decision: StoredDecision): Promise<void> {
    if (!this.mem0) {
      return;
    }

    try {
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
    } catch (error) {
      console.error('Error storing decision in memory:', error);
      throw error;
    }
  }

  /**
   * Store memory from middleware (simplified interface)
   */
  async store(params: {
    decision: string;
    reason: string;
    confidence?: number;
    context: Record<string, any>;
    userId: string;
    outcome?: string;
    metadata?: Record<string, any>;
  }): Promise<void> {
    const storedDecision: StoredDecision = {
      workflowId: params.context.workflowId || 'unknown',
      workflowVersion: params.context.workflowVersion || '1.0',
      stepName: params.context.stepName || 'unknown',
      decision: params.decision,
      reason: params.reason,
      confidence: params.confidence,
      context: params.context,
      timestamp: new Date(),
      executionId: params.userId,
      metadata: params.metadata,
    };

    await this.storeDecision(storedDecision);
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

