/**
 * Compose multiple middleware functions into a single middleware chain
 */

import type { Middleware } from "./types";
import type { StepContext, StepDecision } from "../types";

/**
 * Compose middleware functions into a single chain
 * 
 * @example
 * ```typescript
 * const middleware = composeMiddleware([
 *   loggingMiddleware,
 *   authMiddleware,
 *   memoryMiddleware,
 * ]);
 * ```
 */
export function composeMiddleware(middlewares: Middleware[]): Middleware {
  return async (ctx: StepContext, next: () => Promise<StepDecision | void>): Promise<StepDecision | void> => {
    // Build the middleware chain
    let index = -1;
    
    const dispatch = async (i: number): Promise<StepDecision | void> => {
      if (i <= index) {
        throw new Error('next() called multiple times');
      }
      
      index = i;
      
      if (i >= middlewares.length) {
        return await next();
      }
      
      const middleware = middlewares[i];
      return await middleware(ctx, () => dispatch(i + 1));
    };
    
    return await dispatch(0);
  };
}

