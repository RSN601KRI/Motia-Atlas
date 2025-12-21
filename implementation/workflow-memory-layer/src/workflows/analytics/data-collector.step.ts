/**
 * Data Collector Step
 * Collects data from multiple sources for analytics
 */

import type { EventConfig, Handlers } from 'motia'

export const config: EventConfig = {
  name: 'DataCollector',
  type: 'event',
  subscribes: ['analytics.request'],
  emits: ['data.collected'],
  flows: ['analytics-flow'],
}

export const handler: Handlers['DataCollector'] = async (input, { emit, logger, state }) => {
  const { sources, timeRange, filters } = input || {}
  
  logger.info('Collecting data for analytics', { sources: sources?.length || 0, timeRange })

  const collectedData: any[] = []
  const collectionErrors: any[] = []

  // Collect from each source
  for (const source of sources || []) {
    try {
      // Simulate data collection from source
      const data = await collectFromSource(source, timeRange, filters)
      collectedData.push({
        source: source.name || source.id,
        data,
        collectedAt: new Date().toISOString(),
      })
    } catch (error) {
      collectionErrors.push({
        source: source.name || source.id,
        error: error instanceof Error ? error.message : 'Unknown error',
      })
    }
  }

  // Store collected data
  state.set('analytics-collected', {
    sources: sources?.length || 0,
    records: collectedData.reduce((sum, s) => sum + (s.data?.length || 0), 0),
    errors: collectionErrors.length,
    collectedAt: new Date().toISOString(),
  })

  await emit({
    topic: 'data.collected',
    data: {
      collectedData,
      collectionErrors,
      timeRange,
      filters,
    },
  })

  logger.info('Data collection completed', {
    sources: collectedData.length,
    records: collectedData.reduce((sum, s) => sum + (s.data?.length || 0), 0),
    errors: collectionErrors.length,
  })
}

async function collectFromSource(source: any, timeRange: any, filters: any): Promise<any[]> {
  // Simulate data collection
  await new Promise(resolve => setTimeout(resolve, 100))
  
  return Array.from({ length: Math.floor(Math.random() * 100) + 10 }, (_, i) => ({
    id: `${source.id || source.name}-${i}`,
    value: Math.random() * 100,
    timestamp: new Date(Date.now() - Math.random() * timeRange).toISOString(),
    source: source.name || source.id,
  }))
}

