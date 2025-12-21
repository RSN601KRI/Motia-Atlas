/**
 * Cache Manager Step
 * Manages caching for performance optimization
 */

import type { EventConfig, Handlers } from 'motia'

export const config: EventConfig = {
  name: 'CacheManager',
  type: 'event',
  subscribes: [
    'cache.get',
    'cache.set',
    'order.completed',
    'payment.completed',
    'data.processed',
  ],
  emits: ['cache.hit', 'cache.miss', 'cache.updated'],
  flows: ['master-application-flow'],
}

export const handler: Handlers['CacheManager'] = async (input, { emit, logger, state }) => {
  const { executionId, key, value, ttl = 3600000 } = input || {}
  
  logger.info('Managing cache', { executionId, key, operation: value ? 'set' : 'get' })

  const cacheKey = `cache-${key || executionId}`

  if (value !== undefined) {
    // Set cache
    const cacheEntry = {
      value,
      cachedAt: new Date().toISOString(),
      expiresAt: new Date(Date.now() + ttl).toISOString(),
      ttl,
    }

    state.set(cacheKey, cacheEntry)

    await emit({
      topic: 'cache.updated',
      data: {
        executionId,
        key: cacheKey,
        cachedAt: cacheEntry.cachedAt,
      },
    })

    logger.info('Cache set', { key: cacheKey })
  } else {
    // Get cache
    const cacheEntry = state.get(cacheKey)
    
    if (cacheEntry) {
      const expiresAt = new Date(cacheEntry.expiresAt)
      
      if (Date.now() < expiresAt.getTime()) {
        // Cache hit
        await emit({
          topic: 'cache.hit',
          data: {
            executionId,
            key: cacheKey,
            value: cacheEntry.value,
            cachedAt: cacheEntry.cachedAt,
          },
        })

        logger.info('Cache hit', { key: cacheKey })
        return cacheEntry.value
      } else {
        // Cache expired
        state.delete(cacheKey)
        logger.info('Cache expired', { key: cacheKey })
      }
    }

    // Cache miss
    await emit({
      topic: 'cache.miss',
      data: {
        executionId,
        key: cacheKey,
      },
    })

    logger.info('Cache miss', { key: cacheKey })
    return null
  }
}

