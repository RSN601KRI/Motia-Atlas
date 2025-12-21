/**
 * Middleware type definitions
 */

import type { StepContext, StepDecision } from "../types";

/**
 * Middleware function type
 * 
 * Middleware functions wrap step execution and can:
 * - Modify context before execution
 * - Intercept and modify results after execution
 * - Handle errors
 * - Add side effects (logging, metrics, etc.)
 */
export type Middleware = (
  ctx: StepContext,
  next: () => Promise<StepDecision | void>
) => Promise<StepDecision | void>;

/**
 * Middleware factory type
 * 
 * Factories create middleware instances with configuration
 */
export type MiddlewareFactory<T = any> = (options?: T) => Middleware;

