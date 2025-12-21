/**
 * Analytics Reporter Step
 * Generates comprehensive analytics reports
 */

import type { EventConfig, Handlers } from 'motia'
import { mem0EnhancedService } from '../../services/memory/mem0-enhanced.service'

export const config: EventConfig = {
  name: 'AnalyticsReporter',
  type: 'event',
  subscribes: ['visualization.created'],
  emits: ['report.generated'],
  flows: ['analytics-flow'],
}

export const handler: Handlers['AnalyticsReporter'] = async (input, { emit, logger, state }) => {
  const { visualizations, metadata } = input || {}
  
  logger.info('Generating analytics report', { visualizationsCount: visualizations?.length || 0 })

  // Get all analytics data from state
  const collected = state.get('analytics-collected') || {}
  const preprocessed = state.get('analytics-preprocessed') || {}
  const analytics = state.get('analytics') || {}
  const insights = analytics.insights || {}

  // Generate comprehensive report
  const report = {
    reportId: `RPT-${Date.now()}`,
    generatedAt: new Date().toISOString(),
    summary: {
      dataSources: collected.sources || 0,
      totalRecords: collected.records || 0,
      processedRecords: preprocessed.cleanedRecords || 0,
      insightsGenerated: insights.keyFindings?.length || 0,
      visualizationsCreated: visualizations?.length || 0,
    },
    analytics: analytics.analytics || {},
    insights: insights || {},
    visualizations: visualizations || [],
    recommendations: insights.recommendations || [],
    metadata: {
      ...metadata,
      preprocessingStats: preprocessed,
      collectionStats: collected,
    },
  }

  // Store report
  state.set('analytics-report', report)

  // Store report summary in memory
  try {
    await mem0EnhancedService.addMemory(
      `Analytics report ${report.reportId} generated. Insights: ${insights.summary || 'N/A'}. Key findings: ${insights.keyFindings?.join(', ') || 'None'}`,
      {
        userId: 'system',
        categories: ['analytics', 'report'],
        tags: ['automated', 'analytics-report'],
        metadata: {
          reportId: report.reportId,
          insightsCount: insights.keyFindings?.length || 0,
          recordsAnalyzed: collected.records || 0,
        },
      }
    )
  } catch (error) {
    logger.warn('Failed to store report in memory', { error })
  }

  await emit({
    topic: 'report.generated',
    data: report,
  })

  logger.info('Analytics report generated', {
    reportId: report.reportId,
    insights: insights.keyFindings?.length || 0,
    visualizations: visualizations?.length || 0,
  })
}

