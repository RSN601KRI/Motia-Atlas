/**
 * Data Source Step
 * Fetches data from external sources (API, file, database)
 */

import type { ApiRouteConfig, Handlers } from 'motia'
import { z } from 'zod'

export const config: ApiRouteConfig = {
  name: 'DataSource',
  type: 'api',
  path: '/data-pipeline/source',
  method: 'POST',
  description: 'Fetches data from external sources',
  emits: ['data.fetched'],
  flows: ['data-pipeline-flow'],
  responseSchema: {
    200: z.object({
      success: z.boolean(),
      source: z.string(),
      recordCount: z.number(),
      data: z.array(z.any()),
    }),
  },
}

export const handler: Handlers['DataSource'] = async (req, { emit, logger, state }) => {
  const { sourceType, sourceConfig } = req.body || {}
  
  logger.info('Fetching data from source', { sourceType, sourceConfig })

  // Simulate data fetching from different sources
  let data: any[] = []
  let source = 'unknown'

  switch (sourceType) {
    case 'api':
      // Simulate API call
      source = sourceConfig?.url || 'external-api'
      data = Array.from({ length: 100 }, (_, i) => ({
        id: i + 1,
        name: `Record ${i + 1}`,
        value: Math.random() * 100,
        timestamp: new Date().toISOString(),
      }))
      break

    case 'database':
      // Simulate database query
      source = sourceConfig?.table || 'database-table'
      data = Array.from({ length: 50 }, (_, i) => ({
        id: i + 1,
        field1: `Value ${i + 1}`,
        field2: Math.random() * 50,
      }))
      break

    case 'file':
      // Simulate file reading
      source = sourceConfig?.filename || 'data-file.csv'
      data = Array.from({ length: 200 }, (_, i) => ({
        row: i + 1,
        column1: `Data ${i + 1}`,
        column2: Math.random() * 200,
      }))
      break

    default:
      throw new Error(`Unknown source type: ${sourceType}`)
  }

  // Store in state
  state.set('data-source', {
    source,
    recordCount: data.length,
    fetchedAt: new Date().toISOString(),
  })

  // Emit event for downstream processing
  await emit({
    topic: 'data.fetched',
    data: {
      source,
      recordCount: data.length,
      data: data.slice(0, 10), // Send sample for processing
      metadata: {
        sourceType,
        sourceConfig,
        timestamp: new Date().toISOString(),
      },
    },
  })

  return {
    status: 200,
    body: {
      success: true,
      source,
      recordCount: data.length,
      data: data.slice(0, 10), // Return sample
    },
  }
}

