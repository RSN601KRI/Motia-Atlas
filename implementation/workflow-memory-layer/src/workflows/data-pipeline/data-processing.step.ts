/**
 * Data Processing Step
 * Performs transformations and calculations on data
 */

import type { EventConfig, Handlers } from 'motia'

export const config: EventConfig = {
  name: 'DataProcessing',
  type: 'event',
  subscribes: ['data.fetched'],
  emits: ['data.processed'],
  flows: ['data-pipeline-flow'],
}

export const handler: Handlers['DataProcessing'] = async (input, { emit, logger, state }) => {
  const { data, source, recordCount } = input || {}
  
  logger.info('Processing data', { source, recordCount })

  // Get source data from state
  const sourceData = state.get('data-source') || {}
  
  // Perform transformations
  const processed = (data || []).map((record: any, index: number) => {
    // Example transformations
    return {
      ...record,
      processed: true,
      processedAt: new Date().toISOString(),
      // Add calculated fields
      calculatedValue: (record.value || record.field2 || record.column2 || 0) * 1.1,
      // Add metadata
      processingIndex: index,
      source: source || sourceData.source,
    }
  })

  // Perform aggregations
  const aggregations = {
    total: processed.length,
    sum: processed.reduce((acc: number, r: any) => acc + (r.calculatedValue || 0), 0),
    average: processed.length > 0 
      ? processed.reduce((acc: number, r: any) => acc + (r.calculatedValue || 0), 0) / processed.length 
      : 0,
    min: Math.min(...processed.map((r: any) => r.calculatedValue || 0)),
    max: Math.max(...processed.map((r: any) => r.calculatedValue || 0)),
  }

  // Store processed data
  state.set('data-processing', {
    processedCount: processed.length,
    aggregations,
    processedAt: new Date().toISOString(),
  })

  // Emit for next step
  await emit({
    topic: 'data.processed',
    data: {
      processed,
      aggregations,
      source,
      metadata: {
        processingTime: new Date().toISOString(),
        transformations: ['calculatedValue', 'metadata'],
      },
    },
  })

  logger.info('Data processing completed', { 
    processedCount: processed.length,
    aggregations 
  })
}

