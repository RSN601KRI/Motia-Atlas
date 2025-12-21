/**
 * Memory Middleware for MDWR SDK
 * 
 * Provides automatic memory orchestration for workflow steps:
 * - Searches for relevant memories before step execution
 * - Stores decisions and outcomes after step execution
 * - Enriches context with memory insights
 */

import type { StepContext, StepDecision } from "../types";
import { Mem0MemoryClient } from "../memory/mem0";
import type { Middleware } from "./types";

export interface MemoryMiddlewareOptions {
  /**
   * Maximum number of relevant memories to retrieve
   * @default 5
   */
  maxMemories?: number;
  
  /**
   * Whether to automatically store step decisions as memories
   * @default true
   */
  autoStore?: boolean;
  
  /**
   * Custom user ID extractor function
   */
  userIdExtractor?: (ctx: StepContext) => string | Promise<string>;
  
  /**
   * Custom memory search query builder
   */
  queryBuilder?: (ctx: StepContext) => string | Promise<string>;
  
  /**
   * Whether to fail silently on memory errors
   * @default true
   */
  failSilently?: boolean;
}

/**
 * Memory middleware factory
 */
export function createMemoryMiddleware(options: MemoryMiddlewareOptions = {}): Middleware {
  const {
    maxMemories = 5,
    autoStore = true,
    failSilently = true,
  } = options;

  const memoryClient = new Mem0MemoryClient();

  return async (ctx: StepContext, next: () => Promise<StepDecision | void>): Promise<StepDecision | void> => {
    const { logger } = ctx;

    // Skip if memory client is not configured
    if (!memoryClient.isConfigured()) {
      if (!failSilently) {
        logger?.warn?.('Memory client not configured. Skipping memory operations.');
      }
      return await next();
    }

    // Extract user ID
    const userId = options.userIdExtractor 
      ? await options.userIdExtractor(ctx)
      : extractUserId(ctx);

    // Build search query
    const searchQuery = options.queryBuilder
      ? await options.queryBuilder(ctx)
      : buildSearchQuery(ctx);

    // Before execution: Search for relevant memories
    let relevantMemories: any[] = [];
    
    try {
      relevantMemories = await memoryClient.search({
        query: searchQuery,
        userId,
        limit: maxMemories,
        metadata: {
          workflowId: ctx.workflowId,
          stepName: ctx.stepName,
        },
      });

      if (relevantMemories.length > 0) {
        logger?.info?.(`Found ${relevantMemories.length} relevant memories`, {
          userId,
          stepName: ctx.stepName,
          memories: relevantMemories.map(m => ({
            id: m.id,
            memory: m.memory || m.data?.memory,
            score: m.score,
          })),
        });
      }
    } catch (error) {
      logger?.error?.('Error searching memories', { error, userId, stepName: ctx.stepName });
      if (!failSilently) {
        throw error;
      }
    }

    // Enrich context with memories
    const enrichedContext: StepContext = {
      ...ctx,
      memory: {
        ...ctx.memory,
        relevant: relevantMemories,
        userId,
      },
    };

    // Execute the step
    const result = await next.call({ ctx: enrichedContext });

    // After execution: Store decision as memory if autoStore is enabled
    if (autoStore && result && isDecision(result)) {
      try {
        await memoryClient.store({
          decision: result.decision,
          reason: result.reason,
          confidence: result.confidence,
          context: {
            workflowId: ctx.workflowId || 'unknown',
            workflowVersion: ctx.execution?.workflowVersion || '1.0',
            stepName: ctx.stepName || 'unknown',
            input: sanitizeInput(ctx.input),
            metadata: result.metadata,
          },
          userId,
          outcome: 'pending', // Will be updated later via outcome tracker
        });

        logger?.info?.('Stored decision in memory', {
          userId,
          stepName: ctx.stepName,
          decision: result.decision,
        });
      } catch (error) {
        logger?.error?.('Error storing memory', { error, userId, stepName: ctx.stepName });
        if (!failSilently) {
          throw error;
        }
      }
    }

    return result;
  };
}

/**
 * Extract user ID from context
 */
function extractUserId(ctx: StepContext): string {
  // Try various sources
  if (ctx.input?.userId) return ctx.input.userId;
  if (ctx.input?.user_id) return ctx.input.user_id;
  if (ctx.input?.user?.id) return ctx.input.user.id;
  if (ctx.metadata?.userId) return ctx.metadata.userId;
  if (ctx.metadata?.user_id) return ctx.metadata.user_id;
  
  return 'anonymous';
}

/**
 * Build search query from context
 */
function buildSearchQuery(ctx: StepContext): string {
  const parts: string[] = [];
  
  // Add workflow and step context
  if (ctx.workflowId) parts.push(`workflow: ${ctx.workflowId}`);
  if (ctx.stepName) parts.push(`step: ${ctx.stepName}`);
  
  // Add relevant input fields (avoid sensitive data)
  if (ctx.input && typeof ctx.input === 'object') {
    const text = extractTextFromObject(ctx.input);
    if (text) parts.push(text);
  }
  
  return parts.join(' ');
}

/**
 * Extract text from object, avoiding sensitive fields
 */
function extractTextFromObject(obj: any): string {
  const sensitiveFields = ['password', 'token', 'secret', 'apiKey', 'api_key', 'creditCard', 'ssn'];
  const parts: string[] = [];
  
  if (typeof obj === 'string') {
    return obj;
  }
  
  if (typeof obj === 'object' && obj !== null) {
    for (const [key, value] of Object.entries(obj)) {
      // Skip sensitive fields
      if (sensitiveFields.some(field => key.toLowerCase().includes(field.toLowerCase()))) {
        continue;
      }
      
      if (typeof value === 'string' && value.length > 0) {
        parts.push(value);
      } else if (typeof value === 'object' && value !== null) {
        const nested = extractTextFromObject(value);
        if (nested) parts.push(nested);
      }
    }
  }
  
  return parts.join(' ');
}

/**
 * Sanitize input for memory storage
 */
function sanitizeInput(input: any): any {
  if (!input || typeof input !== 'object') {
    return input;
  }
  
  const sensitiveFields = ['password', 'token', 'secret', 'apiKey', 'api_key', 'creditCard', 'ssn'];
  const sanitized: any = {};
  
  for (const [key, value] of Object.entries(input)) {
    if (sensitiveFields.some(field => key.toLowerCase().includes(field.toLowerCase()))) {
      sanitized[key] = '[REDACTED]';
    } else if (typeof value === 'object' && value !== null) {
      sanitized[key] = sanitizeInput(value);
    } else {
      sanitized[key] = value;
    }
  }
  
  return sanitized;
}

/**
 * Type guard for StepDecision
 */
function isDecision(result: any): result is StepDecision {
  return (
    result &&
    typeof result === 'object' &&
    typeof result.decision === 'string' &&
    typeof result.reason === 'string'
  );
}

/**
 * Default memory middleware instance
 */
export const memoryMiddleware = createMemoryMiddleware();

