/**
 * Validation Middleware
 * 
 * Provides input validation for workflow steps using Zod schemas
 */

import { z } from "zod";
import type { StepContext, StepDecision } from "../types";
import type { Middleware } from "./types";

export interface ValidationMiddlewareOptions {
  /**
   * Zod schema for input validation
   */
  schema: z.ZodSchema;
  
  /**
   * Whether to throw error on validation failure
   * @default true
   */
  throwOnFailure?: boolean;
  
  /**
   * Custom error message formatter
   */
  errorFormatter?: (errors: z.ZodError) => string;
}

/**
 * Create validation middleware
 */
export function createValidationMiddleware(options: ValidationMiddlewareOptions): Middleware {
  const {
    schema,
    throwOnFailure = true,
    errorFormatter = defaultErrorFormatter,
  } = options;

  return async (ctx: StepContext, next: () => Promise<StepDecision | void>): Promise<StepDecision | void> => {
    const { logger } = ctx;

    try {
      // Validate input
      const validatedInput = await schema.parseAsync(ctx.input);
      
      // Replace input with validated input
      ctx.input = validatedInput;
      
      return await next();
    } catch (error) {
      if (error instanceof z.ZodError) {
        const errorMessage = errorFormatter(error);
        logger?.error?.('Validation failed', {
          stepName: ctx.stepName,
          errors: error.errors,
        });
        
        if (throwOnFailure) {
          throw new Error(errorMessage);
        }
        
        return {
          decision: 'reject',
          reason: errorMessage,
          confidence: 1.0,
          metadata: {
            error: 'VALIDATION_FAILED',
            errors: error.errors,
          },
        };
      }
      
      throw error;
    }
  };
}

/**
 * Default error formatter
 */
function defaultErrorFormatter(error: z.ZodError): string {
  const errors = error.errors.map(err => {
    const path = err.path.join('.');
    return `${path}: ${err.message}`;
  });
  
  return `Validation failed: ${errors.join(', ')}`;
}

