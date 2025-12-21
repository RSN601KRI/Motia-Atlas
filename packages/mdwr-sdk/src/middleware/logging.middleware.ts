/**
 * Logging Middleware
 * 
 * Provides structured logging for workflow steps
 */

import type { StepContext, StepDecision } from "../types";
import type { Middleware } from "./types";

export interface LoggingMiddlewareOptions {
  /**
   * Log level for step execution
   * @default 'info'
   */
  level?: 'debug' | 'info' | 'warn' | 'error';
  
  /**
   * Whether to log input
   * @default true
   */
  logInput?: boolean;
  
  /**
   * Whether to log output
   * @default true
   */
  logOutput?: boolean;
  
  /**
   * Whether to log execution time
   * @default true
   */
  logTiming?: boolean;
  
  /**
   * Custom logger function
   */
  logger?: (level: string, message: string, data?: any) => void;
}

/**
 * Create logging middleware
 */
export function createLoggingMiddleware(options: LoggingMiddlewareOptions = {}): Middleware {
  const {
    level = 'info',
    logInput = true,
    logOutput = true,
    logTiming = true,
    logger = defaultLogger,
  } = options;

  return async (ctx: StepContext, next: () => Promise<StepDecision | void>): Promise<StepDecision | void> => {
    const startTime = Date.now();
    const stepName = ctx.stepName || 'unknown';
    
    // Log step start
    logger(level, `Step started: ${stepName}`, {
      workflowId: ctx.workflowId,
      stepName,
      input: logInput ? sanitizeForLogging(ctx.input) : '[REDACTED]',
    });
    
    try {
      // Execute step
      const result = await next();
      
      const executionTime = logTiming ? Date.now() - startTime : undefined;
      
      // Log step completion
      logger(level, `Step completed: ${stepName}`, {
        workflowId: ctx.workflowId,
        stepName,
        output: logOutput ? sanitizeForLogging(result) : '[REDACTED]',
        executionTime,
      });
      
      return result;
    } catch (error) {
      const executionTime = logTiming ? Date.now() - startTime : undefined;
      
      // Log step error
      logger('error', `Step failed: ${stepName}`, {
        workflowId: ctx.workflowId,
        stepName,
        error: error instanceof Error ? error.message : String(error),
        stack: error instanceof Error ? error.stack : undefined,
        executionTime,
      });
      
      throw error;
    }
  };
}

/**
 * Default logger
 */
function defaultLogger(level: string, message: string, data?: any): void {
  const timestamp = new Date().toISOString();
  const logEntry = {
    timestamp,
    level,
    message,
    ...data,
  };
  
  // Use console methods based on level
  switch (level) {
    case 'debug':
      console.debug(JSON.stringify(logEntry));
      break;
    case 'info':
      console.info(JSON.stringify(logEntry));
      break;
    case 'warn':
      console.warn(JSON.stringify(logEntry));
      break;
    case 'error':
      console.error(JSON.stringify(logEntry));
      break;
    default:
      console.log(JSON.stringify(logEntry));
  }
}

/**
 * Sanitize data for logging (remove sensitive fields)
 */
function sanitizeForLogging(data: any): any {
  if (!data || typeof data !== 'object') {
    return data;
  }
  
  const sensitiveFields = ['password', 'token', 'secret', 'apiKey', 'api_key', 'creditCard', 'ssn', 'cvv'];
  const sanitized: any = Array.isArray(data) ? [] : {};
  
  for (const [key, value] of Object.entries(data)) {
    if (sensitiveFields.some(field => key.toLowerCase().includes(field.toLowerCase()))) {
      sanitized[key] = '[REDACTED]';
    } else if (typeof value === 'object' && value !== null) {
      sanitized[key] = sanitizeForLogging(value);
    } else {
      sanitized[key] = value;
    }
  }
  
  return sanitized;
}

