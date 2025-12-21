/**
 * Retry Middleware
 * 
 * Provides automatic retry logic for workflow steps
 */

import type { StepContext, StepDecision } from "../types";
import type { Middleware } from "./types";

export interface RetryMiddlewareOptions {
  /**
   * Maximum number of retry attempts
   * @default 3
   */
  maxAttempts?: number;
  
  /**
   * Initial delay in milliseconds before first retry
   * @default 1000
   */
  initialDelay?: number;
  
  /**
   * Multiplier for exponential backoff
   * @default 2
   */
  backoffMultiplier?: number;
  
  /**
   * Maximum delay in milliseconds
   * @default 30000
   */
  maxDelay?: number;
  
  /**
   * Function to determine if an error should be retried
   */
  shouldRetry?: (error: Error, attempt: number) => boolean;
  
  /**
   * Custom delay function
   */
  delayFunction?: (attempt: number, options: RetryMiddlewareOptions) => number;
}

/**
 * Create retry middleware
 */
export function createRetryMiddleware(options: RetryMiddlewareOptions = {}): Middleware {
  const {
    maxAttempts = 3,
    initialDelay = 1000,
    backoffMultiplier = 2,
    maxDelay = 30000,
    shouldRetry = defaultShouldRetry,
    delayFunction = defaultDelayFunction,
  } = options;

  return async (ctx: StepContext, next: () => Promise<StepDecision | void>): Promise<StepDecision | void> => {
    const { logger } = ctx;
    let lastError: Error | null = null;
    let attempt = 0;
    
    while (attempt < maxAttempts) {
      try {
        return await next();
      } catch (error) {
        lastError = error instanceof Error ? error : new Error(String(error));
        attempt++;
        
        // Check if we should retry
        if (!shouldRetry(lastError, attempt)) {
          logger?.error?.(`Step failed and will not retry: ${ctx.stepName}`, {
            error: lastError.message,
            attempt,
            maxAttempts,
          });
          throw lastError;
        }
        
        // Check if we've exhausted retries
        if (attempt >= maxAttempts) {
          logger?.error?.(`Step failed after ${maxAttempts} attempts: ${ctx.stepName}`, {
            error: lastError.message,
            attempts: attempt,
          });
          throw lastError;
        }
        
        // Calculate delay
        const delay = delayFunction(attempt, options);
        
        logger?.warn?.(`Step failed, retrying in ${delay}ms: ${ctx.stepName}`, {
          error: lastError.message,
          attempt,
          maxAttempts,
          delay,
        });
        
        // Wait before retry
        await sleep(delay);
      }
    }
    
    // This should never be reached, but TypeScript needs it
    throw lastError || new Error('Unknown error');
  };
}

/**
 * Default should retry function
 */
function defaultShouldRetry(error: Error, attempt: number): boolean {
  // Don't retry validation errors or authentication errors
  if (
    error.message.includes('Validation') ||
    error.message.includes('Authentication') ||
    error.message.includes('Authorization')
  ) {
    return false;
  }
  
  // Retry network errors, timeouts, and server errors
  return (
    error.message.includes('timeout') ||
    error.message.includes('network') ||
    error.message.includes('ECONNREFUSED') ||
    error.message.includes('ETIMEDOUT') ||
    error.message.includes('5') // HTTP 5xx errors
  );
}

/**
 * Default delay function (exponential backoff)
 */
function defaultDelayFunction(attempt: number, options: RetryMiddlewareOptions): number {
  const { initialDelay = 1000, backoffMultiplier = 2, maxDelay = 30000 } = options;
  
  const delay = initialDelay * Math.pow(backoffMultiplier, attempt - 1);
  return Math.min(delay, maxDelay);
}

/**
 * Sleep utility
 */
function sleep(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

