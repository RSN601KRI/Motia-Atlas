/**
 * Fallback Handler Step
 * Comprehensive fallback mechanism for all errors
 */

import type { EventConfig, Handlers } from 'motia'
import { mem0EnhancedService } from '../../services/memory/mem0-enhanced.service'

export const config: EventConfig = {
  name: 'FallbackHandler',
  type: 'event',
  subscribes: [
    'error.occurred',
    'error.detected',
    'request.validation-failed',
    'security.failed',
    'order.failed',
    'payment.failed',
    'api.failure',
    'data.validation-failed',
    'approval.validation-failed',
  ],
  emits: [
    'fallback.activated',
    'fallback.retry',
    'fallback.alternative',
    'fallback.skip',
    'fallback.escalate',
    'fallback.completed',
  ],
  flows: ['master-application-flow'],
}

export const handler: Handlers['FallbackHandler'] = async (input, { emit, logger, state }) => {
  const { error, context, classification, retryCount = 0 } = input || {}
  
  logger.info('Fallback handler activated', { 
    error: error instanceof Error ? error.message : String(error),
    context,
    classification,
    retryCount,
  })

  const fallbackId = `FALLBACK-${Date.now()}-${Math.random().toString(36).substring(7)}`
  const errorMessage = error instanceof Error ? error.message : String(error)
  
  // Classify error if not already classified
  const errorType = classification?.type || classifyError(errorMessage)
  const severity = classification?.severity || classifySeverity(errorMessage, context)
  const category = classification?.category || classifyCategory(context)

  // Determine fallback strategy
  const strategy = determineFallbackStrategy(errorType, severity, category, retryCount, context)

  // Store fallback attempt
  const fallbacks = state.get('fallback-attempts') || []
  fallbacks.push({
    fallbackId,
    error: errorMessage,
    errorType,
    severity,
    category,
    strategy,
    retryCount,
    context,
    timestamp: new Date().toISOString(),
  })
  state.set('fallback-attempts', fallbacks)

  logger.info('Fallback strategy determined', { fallbackId, strategy, errorType, severity })

  switch (strategy.type) {
    case 'retry':
      await emit({
        topic: 'fallback.retry',
        data: {
          fallbackId,
          error,
          errorType,
          retryCount: retryCount + 1,
          maxRetries: strategy.maxRetries || 3,
          delay: strategy.delay || 1000,
          context,
        },
      })

      // Trigger retry
      await emit({
        topic: 'retry.initiated',
        data: {
          ...context,
          retryCount: retryCount + 1,
          maxRetries: strategy.maxRetries || 3,
          delay: strategy.delay,
        },
      })
      break

    case 'alternative':
      await emit({
        topic: 'fallback.alternative',
        data: {
          fallbackId,
          error,
          alternative: strategy.alternative,
          context,
        },
      })

      // Try alternative approach
      if (strategy.alternative === 'cache') {
        await emit({
          topic: 'cache.get',
          data: {
            ...context,
            fallback: true,
          },
        })
      } else if (strategy.alternative === 'default') {
        await emit({
          topic: 'default.value',
          data: {
            ...context,
            fallback: true,
          },
        })
      }
      break

    case 'skip':
      await emit({
        topic: 'fallback.skip',
        data: {
          fallbackId,
          error,
          reason: strategy.reason,
          context,
        },
      })

      // Continue workflow with skipped step
      await emit({
        topic: 'workflow.continue',
        data: {
          ...context,
          skipped: true,
          reason: strategy.reason,
        },
      })
      break

    case 'escalate':
      await emit({
        topic: 'fallback.escalate',
        data: {
          fallbackId,
          error,
          escalationLevel: strategy.escalationLevel || 'admin',
          context,
        },
      })

      // Escalate to admin/human
      await emit({
        topic: 'admin.alert',
        data: {
          error,
          errorType,
          severity,
          context,
          fallbackId,
        },
      })
      break

    case 'graceful-degradation':
      await emit({
        topic: 'fallback.graceful-degradation',
        data: {
          fallbackId,
          error,
          degradedFeatures: strategy.degradedFeatures || [],
          context,
        },
      })

      // Continue with reduced functionality
      await emit({
        topic: 'workflow.continue',
        data: {
          ...context,
          degraded: true,
          degradedFeatures: strategy.degradedFeatures,
        },
      })
      break
  }

  await emit({
    topic: 'fallback.activated',
    data: {
      fallbackId,
      strategy,
      errorType,
      severity,
      context,
    },
  })

  // Store fallback in memory for learning
  try {
    await mem0EnhancedService.addMemory(
      `Fallback ${strategy.type} activated for ${errorType} error. Severity: ${severity}, Category: ${category}`,
      {
        userId: context?.userId || 'system',
        categories: ['fallback', 'error-recovery'],
        tags: [errorType, severity, strategy.type],
        metadata: {
          fallbackId,
          errorType,
          severity,
          category,
          strategy: strategy.type,
          retryCount,
        },
      }
    )
  } catch (error) {
    logger.warn('Failed to store fallback in memory', { error })
  }

  logger.info('Fallback handler completed', { fallbackId, strategy: strategy.type })
}

function classifyError(errorMessage: string): string {
  if (errorMessage.includes('timeout') || errorMessage.includes('ETIMEDOUT')) return 'timeout'
  if (errorMessage.includes('network') || errorMessage.includes('ECONNREFUSED')) return 'network'
  if (errorMessage.includes('validation') || errorMessage.includes('invalid')) return 'validation'
  if (errorMessage.includes('permission') || errorMessage.includes('unauthorized')) return 'permission'
  if (errorMessage.includes('not found') || errorMessage.includes('404')) return 'not-found'
  if (errorMessage.includes('server error') || errorMessage.includes('500')) return 'server-error'
  if (errorMessage.includes('rate limit')) return 'rate-limit'
  return 'unknown'
}

function classifySeverity(errorMessage: string, context: any): string {
  if (errorMessage.includes('critical') || errorMessage.includes('fatal')) return 'critical'
  if (errorMessage.includes('permission') || errorMessage.includes('unauthorized')) return 'high'
  if (context?.priority === 'critical' || context?.priority === 'urgent') return 'high'
  if (errorMessage.includes('timeout') || errorMessage.includes('network')) return 'medium'
  if (errorMessage.includes('validation')) return 'low'
  return 'medium'
}

function classifyCategory(context: any): string {
  if (context?.subsystem) return context.subsystem
  if (context?.api) return 'api'
  if (context?.data) return 'data'
  if (context?.payment) return 'payment'
  if (context?.order) return 'order'
  return 'general'
}

function determineFallbackStrategy(
  errorType: string,
  severity: string,
  category: string,
  retryCount: number,
  context: any
): { type: string; maxRetries?: number; delay?: number; alternative?: string; reason?: string; escalationLevel?: string; degradedFeatures?: string[] } {
  // Retry for transient errors
  if (['timeout', 'network', 'server-error'].includes(errorType) && retryCount < 3) {
    return {
      type: 'retry',
      maxRetries: 3,
      delay: Math.min(1000 * Math.pow(2, retryCount), 10000), // Exponential backoff
    }
  }

  // Alternative for certain errors
  if (errorType === 'not-found' && category === 'data') {
    return {
      type: 'alternative',
      alternative: 'cache',
    }
  }

  if (errorType === 'validation' && retryCount >= 3) {
    return {
      type: 'alternative',
      alternative: 'default',
    }
  }

  // Skip for non-critical errors
  if (severity === 'low' && errorType === 'validation') {
    return {
      type: 'skip',
      reason: 'Non-critical validation error',
    }
  }

  // Graceful degradation for partial failures
  if (errorType === 'rate-limit' || (errorType === 'network' && retryCount >= 3)) {
    return {
      type: 'graceful-degradation',
      degradedFeatures: ['real-time-updates', 'advanced-features'],
    }
  }

  // Escalate for critical errors
  if (severity === 'critical' || severity === 'high' || retryCount >= 3) {
    return {
      type: 'escalate',
      escalationLevel: severity === 'critical' ? 'admin' : 'supervisor',
    }
  }

  // Default: retry
  return {
    type: 'retry',
    maxRetries: 3,
    delay: 1000,
  }
}

