/**
 * API Transformer Step
 * Transforms API responses to standardized format
 */

import type { EventConfig, Handlers } from 'motia'

export const config: EventConfig = {
  name: 'APITransformer',
  type: 'event',
  subscribes: ['api.success'],
  emits: ['api.transformed'],
  flows: ['integration-flow'],
}

export const handler: Handlers['APITransformer'] = async (input, { emit, logger, state }) => {
  const { api, index, response } = input || {}
  
  logger.info('Transforming API response', { api: api?.name || api?.url, index })

  // Transform response to standardized format
  const transformed = {
    api: api?.name || api?.url || 'unknown',
    index,
    status: response?.status || 200,
    data: response?.data || response,
    metadata: {
      transformedAt: new Date().toISOString(),
      originalResponse: response,
      transformationRules: api?.transformRules || 'default',
    },
    // Add computed fields
    success: (response?.status || 200) >= 200 && (response?.status || 200) < 300,
    timestamp: new Date().toISOString(),
  }

  // Apply custom transformations if specified
  if (api?.transformRules) {
    try {
      // Apply transformation rules
      if (api.transformRules === 'normalize') {
        transformed.data = normalizeData(transformed.data)
      } else if (api.transformRules === 'enrich') {
        transformed.data = enrichData(transformed.data, api)
      }
    } catch (error) {
      logger.warn('Transformation failed', { error, api: api?.name })
    }
  }

  // Store transformed response
  state.set(`api-transformed-${index}`, transformed)

  await emit({
    topic: 'api.transformed',
    data: transformed,
  })

  logger.info('API response transformed', { api: api?.name || api?.url, index })
}

function normalizeData(data: any): any {
  if (Array.isArray(data)) {
    return data.map(normalizeData)
  }
  if (typeof data === 'object' && data !== null) {
    const normalized: any = {}
    for (const [key, value] of Object.entries(data)) {
      normalized[key.toLowerCase().replace(/\s+/g, '_')] = normalizeData(value)
    }
    return normalized
  }
  return data
}

function enrichData(data: any, api: any): any {
  return {
    ...data,
    _enriched: {
      source: api?.name || api?.url,
      enrichedAt: new Date().toISOString(),
      version: api?.version || '1.0',
    },
  }
}

