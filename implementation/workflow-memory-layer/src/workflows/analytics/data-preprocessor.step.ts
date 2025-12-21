/**
 * Data Preprocessor Step
 * Preprocesses collected data for analysis
 */

import type { EventConfig, Handlers } from 'motia'

export const config: EventConfig = {
  name: 'DataPreprocessor',
  type: 'event',
  subscribes: ['data.collected'],
  emits: ['data.preprocessed'],
  flows: ['analytics-flow'],
}

export const handler: Handlers['DataPreprocessor'] = async (input, { emit, logger, state }) => {
  const { collectedData } = input || {}
  
  logger.info('Preprocessing data', { sources: collectedData?.length || 0 })

  const preprocessed: any[] = []
  const preprocessingStats = {
    totalRecords: 0,
    cleanedRecords: 0,
    removedOutliers: 0,
    normalized: 0,
  }

  // Preprocess each source's data
  for (const sourceData of collectedData || []) {
    const { source, data } = sourceData
    
    // Clean data
    const cleaned = data.filter((record: any) => {
      preprocessingStats.totalRecords++
      // Remove null/undefined values
      if (record.value == null) return false
      // Remove invalid timestamps
      if (!record.timestamp || isNaN(new Date(record.timestamp).getTime())) return false
      preprocessingStats.cleanedRecords++
      return true
    })

    // Remove outliers (simple IQR method)
    const values = cleaned.map((r: any) => r.value)
    const q1 = calculatePercentile(values, 25)
    const q3 = calculatePercentile(values, 75)
    const iqr = q3 - q1
    const lowerBound = q1 - 1.5 * iqr
    const upperBound = q3 + 1.5 * iqr

    const withoutOutliers = cleaned.filter((record: any) => {
      if (record.value < lowerBound || record.value > upperBound) {
        preprocessingStats.removedOutliers++
        return false
      }
      return true
    })

    // Normalize values
    const maxValue = Math.max(...withoutOutliers.map((r: any) => r.value))
    const normalized = withoutOutliers.map((record: any) => {
      preprocessingStats.normalized++
      return {
        ...record,
        normalizedValue: maxValue > 0 ? record.value / maxValue : 0,
        originalValue: record.value,
      }
    })

    preprocessed.push({
      source,
      data: normalized,
      stats: {
        original: data.length,
        cleaned: cleaned.length,
        final: normalized.length,
      },
    })
  }

  // Store preprocessing results
  state.set('analytics-preprocessed', {
    ...preprocessingStats,
    sources: preprocessed.length,
    preprocessedAt: new Date().toISOString(),
  })

  await emit({
    topic: 'data.preprocessed',
    data: {
      preprocessed,
      stats: preprocessingStats,
    },
  })

  logger.info('Data preprocessing completed', {
    sources: preprocessed.length,
    totalRecords: preprocessingStats.totalRecords,
    cleanedRecords: preprocessingStats.cleanedRecords,
    removedOutliers: preprocessingStats.removedOutliers,
  })
}

function calculatePercentile(sorted: number[], percentile: number): number {
  const index = (percentile / 100) * (sorted.length - 1)
  const lower = Math.floor(index)
  const upper = Math.ceil(index)
  const weight = index - lower
  return sorted[lower] * (1 - weight) + sorted[upper] * weight
}

