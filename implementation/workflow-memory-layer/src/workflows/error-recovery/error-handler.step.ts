/**
 * Error Recovery Handler Step
 * Handles errors and implements recovery strategies
 */

import type { EventConfig, Handlers } from 'motia'

export const config: EventConfig = {
  name: 'ErrorHandler',
  type: 'event',
  subscribes: ['error.occurred', 'data.validation-failed', 'api.failure'],
  emits: ['error.recovered', 'error.escalated', 'retry.initiated'],
  flows: ['error-recovery-flow'],
}

export const handler: Handlers['ErrorHandler'] = async (input, { emit, logger, state }) => {
  const { error, context, retryCount = 0, maxRetries = 3 } = input || {}
  
  logger.info('Handling error', { error, context, retryCount })

  const errorType = classifyError(error)
  const recoveryStrategy = getRecoveryStrategy(errorType, retryCount, maxRetries)

  // Store error for analysis
  const errorLog = {
    error: error instanceof Error ? error.message : String(error),
    errorType,
    context,
    retryCount,
    timestamp: new Date().toISOString(),
    strategy: recoveryStrategy.type,
  }

  const errors = state.get('errors') || []
  errors.push(errorLog)
  state.set('errors', errors)

  switch (recoveryStrategy.type) {
    case 'retry':
      logger.info('Retrying operation', { retryCount: retryCount + 1, maxRetries })
      
      await emit({
        topic: 'retry.initiated',
        data: {
          ...context,
          retryCount: retryCount + 1,
          maxRetries,
          delay: recoveryStrategy.delay,
        },
      })
      break

    case 'fallback':
      logger.info('Using fallback strategy', { fallback: recoveryStrategy.fallback })
      
      await emit({
        topic: 'error.recovered',
        data: {
          error,
          recovery: 'fallback',
          fallback: recoveryStrategy.fallback,
          context,
        },
      })
      break

    case 'skip':
      logger.warn('Skipping failed operation', { context })
      
      await emit({
        topic: 'error.recovered',
        data: {
          error,
          recovery: 'skip',
          context,
        },
      })
      break

    case 'escalate':
      logger.error('Escalating error', { error, context })
      
      await emit({
        topic: 'error.escalated',
        data: {
          error,
          context,
          escalationReason: recoveryStrategy.reason,
        },
      })
      break
  }
}

function classifyError(error: any): string {
  const errorMessage = error instanceof Error ? error.message : String(error)
  
  if (errorMessage.includes('timeout') || errorMessage.includes('ETIMEDOUT')) {
    return 'timeout'
  }
  if (errorMessage.includes('network') || errorMessage.includes('ECONNREFUSED')) {
    return 'network'
  }
  if (errorMessage.includes('validation') || errorMessage.includes('invalid')) {
    return 'validation'
  }
  if (errorMessage.includes('permission') || errorMessage.includes('unauthorized')) {
    return 'permission'
  }
  
  return 'unknown'
}

function getRecoveryStrategy(
  errorType: string,
  retryCount: number,
  maxRetries: number
): { type: string; delay?: number; fallback?: string; reason?: string } {
  // Retry for transient errors
  if (['timeout', 'network'].includes(errorType) && retryCount < maxRetries) {
    return {
      type: 'retry',
      delay: Math.min(1000 * Math.pow(2, retryCount), 10000), // Exponential backoff, max 10s
    }
  }

  // Fallback for certain errors
  if (errorType === 'validation' && retryCount >= maxRetries) {
    return {
      type: 'fallback',
      fallback: 'use-default-values',
    }
  }

  // Skip non-critical errors
  if (errorType === 'unknown' && retryCount >= maxRetries) {
    return {
      type: 'skip',
    }
  }

  // Escalate critical errors
  if (errorType === 'permission' || retryCount >= maxRetries) {
    return {
      type: 'escalate',
      reason: `Error type: ${errorType}, Retry count: ${retryCount}`,
    }
  }

  return {
    type: 'escalate',
    reason: 'Unknown recovery strategy',
  }
}

