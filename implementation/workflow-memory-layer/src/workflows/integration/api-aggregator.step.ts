/**
 * API Aggregator Step
 * Aggregates results from multiple API calls
 */

import type { EventConfig, Handlers } from 'motia'

export const config: EventConfig = {
  name: 'APIAggregator',
  type: 'event',
  subscribes: ['api.transformed', 'api.failure'],
  emits: ['api.aggregated', 'orchestration.complete'],
  flows: ['integration-flow'],
}

export const handler: Handlers['APIAggregator'] = async (input, { emit, logger, state }) => {
  const { api, index, success, error } = input || {}
  
  logger.info('Aggregating API results', { api: api?.name || api?.url, index, success })

  // Get orchestration context
  const orchestrationId = state.get('orchestration-id') || `orch-${Date.now()}`
  let aggregated = state.get(`api-aggregated-${orchestrationId}`) || {
    orchestrationId,
    results: [],
    errors: [],
    startTime: Date.now(),
    completed: [],
  }

  if (success !== false) {
    // Add successful result
    const transformed = state.get(`api-transformed-${index}`) || input
    aggregated.results.push({
      api: api?.name || api?.url,
      index,
      data: transformed.data || transformed,
      timestamp: transformed.timestamp || new Date().toISOString(),
    })
  } else {
    // Add error
    aggregated.errors.push({
      api: api?.name || api?.url,
      index,
      error: error || 'Unknown error',
      timestamp: new Date().toISOString(),
    })
  }

  aggregated.completed.push(index)
  aggregated.lastUpdate = new Date().toISOString()

  // Check if all APIs are complete
  const totalAPIs = state.get('orchestration-total') || 0
  const allComplete = aggregated.completed.length >= totalAPIs

  state.set(`api-aggregated-${orchestrationId}`, aggregated)

  if (allComplete) {
    // All APIs completed, finalize aggregation
    const duration = Date.now() - aggregated.startTime
    const finalAggregated = {
      ...aggregated,
      duration,
      summary: {
        total: totalAPIs,
        successful: aggregated.results.length,
        failed: aggregated.errors.length,
        successRate: (aggregated.results.length / totalAPIs) * 100,
      },
      completedAt: new Date().toISOString(),
    }

    state.set(`api-aggregated-${orchestrationId}`, finalAggregated)

    await emit({
      topic: 'api.aggregated',
      data: finalAggregated,
    })

    await emit({
      topic: 'orchestration.complete',
      data: finalAggregated,
    })

    logger.info('API aggregation completed', {
      orchestrationId,
      successful: finalAggregated.summary.successful,
      failed: finalAggregated.summary.failed,
      duration: `${duration}ms`,
    })
  } else {
    // Still waiting for more results
    await emit({
      topic: 'api.aggregated',
      data: {
        ...aggregated,
        pending: totalAPIs - aggregated.completed.length,
      },
    })
  }
}

