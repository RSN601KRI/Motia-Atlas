/**
 * Authentication & Authorization Middleware
 * 
 * Provides authentication and authorization checks for workflow steps
 */

import type { StepContext, StepDecision } from "../types";
import type { Middleware } from "./types";

export interface AuthMiddlewareOptions {
  /**
   * Function to extract authentication token from context
   */
  tokenExtractor?: (ctx: StepContext) => string | null | Promise<string | null>;
  
  /**
   * Function to validate token and extract user info
   */
  tokenValidator?: (token: string) => Promise<{ userId: string; roles?: string[] } | null>;
  
  /**
   * Required roles for step execution
   */
  requiredRoles?: string[];
  
  /**
   * Whether to throw error on auth failure
   * @default true
   */
  throwOnFailure?: boolean;
}

/**
 * Create authentication middleware
 */
export function createAuthMiddleware(options: AuthMiddlewareOptions = {}): Middleware {
  const {
    tokenExtractor = defaultTokenExtractor,
    tokenValidator,
    requiredRoles = [],
    throwOnFailure = true,
  } = options;

  return async (ctx: StepContext, next: () => Promise<StepDecision | void>): Promise<StepDecision | void> => {
    const { logger } = ctx;

    // Extract token
    const token = await tokenExtractor(ctx);
    
    if (!token) {
      const error = new Error('Authentication required');
      logger?.error?.('Authentication failed: No token provided', { stepName: ctx.stepName });
      
      if (throwOnFailure) {
        throw error;
      }
      
      return {
        decision: 'reject',
        reason: 'Authentication required',
        confidence: 1.0,
        metadata: { error: 'AUTH_REQUIRED' },
      };
    }

    // Validate token if validator provided
    if (tokenValidator) {
      const userInfo = await tokenValidator(token);
      
      if (!userInfo) {
        const error = new Error('Invalid authentication token');
        logger?.error?.('Authentication failed: Invalid token', { stepName: ctx.stepName });
        
        if (throwOnFailure) {
          throw error;
        }
        
        return {
          decision: 'reject',
          reason: 'Invalid authentication token',
          confidence: 1.0,
          metadata: { error: 'AUTH_INVALID' },
        };
      }

      // Check roles if required
      if (requiredRoles.length > 0) {
        const userRoles = userInfo.roles || [];
        const hasRequiredRole = requiredRoles.some(role => userRoles.includes(role));
        
        if (!hasRequiredRole) {
          const error = new Error('Insufficient permissions');
          logger?.error?.('Authorization failed: Insufficient roles', {
            stepName: ctx.stepName,
            requiredRoles,
            userRoles,
          });
          
          if (throwOnFailure) {
            throw error;
          }
          
          return {
            decision: 'reject',
            reason: 'Insufficient permissions',
            confidence: 1.0,
            metadata: { error: 'AUTH_INSUFFICIENT_ROLES', requiredRoles, userRoles },
          };
        }
      }

      // Attach user info to context
      ctx.metadata = {
        ...ctx.metadata,
        userId: userInfo.userId,
        userRoles: userInfo.roles,
      };
    }

    return await next();
  };
}

/**
 * Default token extractor
 */
function defaultTokenExtractor(ctx: StepContext): string | null {
  // Try various sources
  if (ctx.input?.token) return ctx.input.token;
  if (ctx.input?.accessToken) return ctx.input.accessToken;
  if (ctx.input?.authToken) return ctx.input.authToken;
  if (ctx.metadata?.token) return ctx.metadata.token;
  
  // Try headers (if available)
  if (ctx.input?.headers) {
    const headers = ctx.input.headers;
    if (headers.authorization) {
      const authHeader = headers.authorization;
      if (authHeader.startsWith('Bearer ')) {
        return authHeader.substring(7);
      }
      return authHeader;
    }
    if (headers['x-auth-token']) return headers['x-auth-token'];
    if (headers['x-access-token']) return headers['x-access-token'];
  }
  
  return null;
}

