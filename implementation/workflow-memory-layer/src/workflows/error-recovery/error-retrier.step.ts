/**
 * Error Retrier Step
 * Implements retry logic with exponential backoff
 */

import type { EventConfig, Handlers } from 'motia'

export const config: EventConfig = {
  name: 'ErrorRetrier',
  type: 'event',
  subscribes: ['retry.initiated'],
  emits: ['retry.attempted', 'retry.succeeded', 'retry.failed'],
  flows: ['error-recovery-flow'],
}

export const handler: Handlers['ErrorRetrier'] = async (input, { emit, logger, state }) => {
  const { context, retryCount, maxRetries, delay } = input || {}
  
  logger.info('Attempting retry', { retryCount, maxRetries, delay })

  // Wait for delay (exponential backoff)
  if (delay) {
    await new Promise(resolve => setTimeout(resolve, delay))
  }

  // Store retry attempt
  const retries = state.get('retry-attempts') || []
  retries.push({
    retryCount,
    maxRetries,
    delay,
    attemptedAt: new Date().toISOString(),
    context,
  })
  state.set('retry-attempts', retries)

  await emit({
    topic: 'retry.attempted',
    data: {
      retryCount,
      maxRetries,
      context,
      timestamp: new Date().toISOString(),
    },
  })

  // Simulate retry attempt
  const success = Math.random() > 0.3 // 70% success rate on retry

  if (success) {
    await emit({
      topic: 'retry.succeeded',
      data: {
        retryCount,
        context,
        timestamp: new Date().toISOString(),
      },
    })
    logger.info('Retry succeeded', { retryCount })
  } else if (retryCount < maxRetries) {
    // Retry again
    const nextDelay = Math.min(delay * 2, 30000) // Double delay, max 30s
    await emit({
      topic: 'retry.initiated',
      data: {
        ...context,
        retryCount: retryCount + 1,
        maxRetries,
        delay: nextDelay,
      },
    })
    logger.info('Retry failed, attempting again', { retryCount: retryCount + 1 })
  } else {
    await emit({
      topic: 'retry.failed',
      data: {
        retryCount,
        maxRetries,
        context,
        timestamp: new Date().toISOString(),
      },
    })
    logger.warn('Retry failed after max attempts', { retryCount, maxRetries })
  }
}

