/**
 * API Orchestrator Step
 * Orchestrates multiple API calls with error handling and retries
 */

import type { ApiRouteConfig, Handlers } from 'motia'
import { z } from 'zod'

export const config: ApiRouteConfig = {
  name: 'APIOrchestrator',
  type: 'api',
  path: '/integration/orchestrate',
  method: 'POST',
  description: 'Orchestrates multiple API calls',
  emits: ['api.call', 'api.success', 'api.failure', 'orchestration.complete'],
  flows: ['integration-flow'],
  responseSchema: {
    200: z.object({
      success: z.boolean(),
      results: z.array(z.any()),
      errors: z.array(z.any()).optional(),
      duration: z.number(),
    }),
  },
}

export const handler: Handlers['APIOrchestrator'] = async (req, { emit, logger, state }) => {
  const { apis, strategy = 'parallel' } = req.body || {}
  
  const startTime = Date.now()
  const orchestrationId = `orch-${Date.now()}-${Math.random().toString(36).substring(7)}`
  
  logger.info('Starting API orchestration', { orchestrationId, apiCount: apis?.length || 0, strategy })

  if (!apis || !Array.isArray(apis) || apis.length === 0) {
    return {
      status: 400,
      body: { error: 'No APIs provided' },
    }
  }

  // Store orchestration context
  state.set('orchestration-id', orchestrationId)
  state.set('orchestration-total', apis.length)
  state.set('orchestration-strategy', strategy)

  const results: any[] = []
  const errors: any[] = []

  // Execute APIs based on strategy
  if (strategy === 'parallel') {
    // Execute all APIs in parallel
    const promises = apis.map(async (api: any, index: number) => {
      try {
        await emit({
          topic: 'api.call',
          data: { api, index, timestamp: new Date().toISOString() },
        })

        // Simulate API call
        const response = await simulateAPICall(api)
        
        await emit({
          topic: 'api.success',
          data: { api, index, response },
        })

        return { api, index, success: true, response }
      } catch (error) {
        await emit({
          topic: 'api.failure',
          data: { api, index, error: error instanceof Error ? error.message : 'Unknown error' },
        })

        return { api, index, success: false, error: error instanceof Error ? error.message : 'Unknown error' }
      }
    })

    const apiResults = await Promise.allSettled(promises)
    
    apiResults.forEach((result, index) => {
      if (result.status === 'fulfilled') {
        if (result.value.success) {
          results.push(result.value)
        } else {
          errors.push(result.value)
        }
      } else {
        errors.push({ api: apis[index], error: result.reason })
      }
    })
  } else {
    // Sequential execution
    for (let i = 0; i < apis.length; i++) {
      const api = apis[i]
      try {
        await emit({
          topic: 'api.call',
          data: { api, index: i, timestamp: new Date().toISOString() },
        })

        const response = await simulateAPICall(api)
        
        await emit({
          topic: 'api.success',
          data: { api, index: i, response },
        })

        results.push({ api, index: i, success: true, response })

        // If sequential and stopOnError is true, break on error
        if (api.stopOnError && errors.length > 0) {
          break
        }
      } catch (error) {
        await emit({
          topic: 'api.failure',
          data: { api, index: i, error: error instanceof Error ? error.message : 'Unknown error' },
        })

        errors.push({ api, index: i, error: error instanceof Error ? error.message : 'Unknown error' })

        if (api.stopOnError) {
          break
        }
      }
    }
  }

  const duration = Date.now() - startTime

  // Store orchestration results
  state.set('orchestration-results', {
    strategy,
    total: apis.length,
    successful: results.length,
    failed: errors.length,
    duration,
    timestamp: new Date().toISOString(),
  })

  await emit({
    topic: 'orchestration.complete',
    data: {
      strategy,
      results,
      errors,
      duration,
    },
  })

  logger.info('API orchestration completed', {
    successful: results.length,
    failed: errors.length,
    duration: `${duration}ms`,
  })

  return {
    status: 200,
    body: {
      success: errors.length === 0,
      results,
      errors: errors.length > 0 ? errors : undefined,
      duration,
    },
  }
}

// Simulate API call
async function simulateAPICall(api: any): Promise<any> {
  // Simulate network delay
  await new Promise(resolve => setTimeout(resolve, Math.random() * 1000 + 100))

  // Simulate occasional failures
  if (Math.random() < 0.1) { // 10% failure rate
    throw new Error(`API call failed: ${api.url || api.name}`)
  }

  return {
    status: 200,
    data: {
      api: api.url || api.name,
      response: `Response from ${api.url || api.name}`,
      timestamp: new Date().toISOString(),
    },
  }
}

