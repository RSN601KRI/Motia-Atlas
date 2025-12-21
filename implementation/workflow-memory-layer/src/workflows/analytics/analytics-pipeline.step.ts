/**
 * Analytics Pipeline Step
 * Processes data for analytics and generates insights
 */

import type { EventConfig, Handlers } from 'motia'
import { mem0EnhancedService } from '../../services/memory/mem0-enhanced.service'

export const config: EventConfig = {
  name: 'AnalyticsPipeline',
  type: 'event',
  subscribes: ['data.preprocessed', 'data.validated', 'data.processed'],
  emits: ['analytics.processed', 'insights.generated'],
  flows: ['analytics-flow'],
}

export const handler: Handlers['AnalyticsPipeline'] = async (input, { emit, logger, state }) => {
  const { validated, processed, aggregations } = input || {}
  
  logger.info('Processing analytics', { recordCount: (validated || processed || []).length })

  const data = validated || processed || []
  
  // Perform analytics
  const analytics = {
    descriptive: {
      count: data.length,
      mean: data.length > 0
        ? data.reduce((acc: number, r: any) => acc + (r.calculatedValue || 0), 0) / data.length
        : 0,
      median: calculateMedian(data.map((r: any) => r.calculatedValue || 0)),
      stdDev: calculateStdDev(data.map((r: any) => r.calculatedValue || 0)),
      min: Math.min(...data.map((r: any) => r.calculatedValue || 0)),
      max: Math.max(...data.map((r: any) => r.calculatedValue || 0)),
    },
    trends: {
      increasing: data.filter((r: any, i: number, arr: any[]) => 
        i > 0 && (r.calculatedValue || 0) > (arr[i - 1].calculatedValue || 0)
      ).length,
      decreasing: data.filter((r: any, i: number, arr: any[]) => 
        i > 0 && (r.calculatedValue || 0) < (arr[i - 1].calculatedValue || 0)
      ).length,
    },
    distribution: {
      quartiles: calculateQuartiles(data.map((r: any) => r.calculatedValue || 0)),
      outliers: detectOutliers(data.map((r: any) => r.calculatedValue || 0)),
    },
  }

  // Generate insights
  const insights = generateInsights(analytics, data)

  // Store analytics
  state.set('analytics', {
    analytics,
    insights,
    processedAt: new Date().toISOString(),
  })

  // Store insights in memory for future reference
  try {
    await mem0EnhancedService.addMemory(
      `Analytics insights: ${insights.summary}`,
      {
        userId: 'system',
        categories: ['analytics', 'insights'],
        tags: ['automated', 'data-analysis'],
        metadata: {
          recordCount: data.length,
          insights: insights.keyFindings,
          timestamp: new Date().toISOString(),
        },
      }
    )
  } catch (error) {
    logger.warn('Failed to store insights in memory', { error })
  }

  await emit({
    topic: 'insights.generated',
    data: {
      analytics,
      insights,
      metadata: {
        processedAt: new Date().toISOString(),
        dataSource: input.source,
      },
    },
  })

  logger.info('Analytics processing completed', {
    insightsCount: insights.keyFindings.length,
    summary: insights.summary,
  })
}

// Helper functions
function calculateMedian(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b)
  const mid = Math.floor(sorted.length / 2)
  return sorted.length % 2 === 0
    ? (sorted[mid - 1] + sorted[mid]) / 2
    : sorted[mid]
}

function calculateStdDev(values: number[]): number {
  const mean = values.reduce((a, b) => a + b, 0) / values.length
  const squaredDiffs = values.map(v => Math.pow(v - mean, 2))
  const avgSquaredDiff = squaredDiffs.reduce((a, b) => a + b, 0) / values.length
  return Math.sqrt(avgSquaredDiff)
}

function calculateQuartiles(values: number[]): { q1: number; q2: number; q3: number } {
  const sorted = [...values].sort((a, b) => a - b)
  return {
    q1: calculatePercentile(sorted, 25),
    q2: calculatePercentile(sorted, 50),
    q3: calculatePercentile(sorted, 75),
  }
}

function calculatePercentile(sorted: number[], percentile: number): number {
  const index = (percentile / 100) * (sorted.length - 1)
  const lower = Math.floor(index)
  const upper = Math.ceil(index)
  const weight = index - lower
  return sorted[lower] * (1 - weight) + sorted[upper] * weight
}

function detectOutliers(values: number[]): number[] {
  const sorted = [...values].sort((a, b) => a - b)
  const q1 = calculatePercentile(sorted, 25)
  const q3 = calculatePercentile(sorted, 75)
  const iqr = q3 - q1
  const lowerBound = q1 - 1.5 * iqr
  const upperBound = q3 + 1.5 * iqr
  return values.filter(v => v < lowerBound || v > upperBound)
}

function generateInsights(analytics: any, data: any[]): any {
  const insights = {
    summary: '',
    keyFindings: [] as string[],
    recommendations: [] as string[],
  }

  // Generate summary
  insights.summary = `Analyzed ${data.length} records. Mean value: ${analytics.descriptive.mean.toFixed(2)}. `

  // Key findings
  if (analytics.trends.increasing > analytics.trends.decreasing) {
    insights.keyFindings.push('Overall increasing trend detected')
  } else if (analytics.trends.decreasing > analytics.trends.increasing) {
    insights.keyFindings.push('Overall decreasing trend detected')
  }

  if (analytics.distribution.outliers.length > 0) {
    insights.keyFindings.push(`${analytics.distribution.outliers.length} outliers detected`)
  }

  if (analytics.descriptive.stdDev > analytics.descriptive.mean * 0.5) {
    insights.keyFindings.push('High variability in data')
  }

  // Recommendations
  if (analytics.distribution.outliers.length > data.length * 0.1) {
    insights.recommendations.push('Consider investigating outliers as they represent >10% of data')
  }

  if (analytics.descriptive.stdDev > analytics.descriptive.mean) {
    insights.recommendations.push('High standard deviation suggests need for data normalization')
  }

  return insights
}

