/**
 * Analytics Visualizer Step
 * Creates visualizations from analytics results
 */

import type { EventConfig, Handlers } from 'motia'

export const config: EventConfig = {
  name: 'AnalyticsVisualizer',
  type: 'event',
  subscribes: ['insights.generated'],
  emits: ['visualization.created'],
  flows: ['analytics-flow'],
}

export const handler: Handlers['AnalyticsVisualizer'] = async (input, { emit, logger, state }) => {
  const { analytics, insights } = input || {}
  
  logger.info('Creating visualizations', { insightsCount: insights?.keyFindings?.length || 0 })

  const visualizations: any[] = []

  // Create time series chart
  if (analytics?.descriptive) {
    visualizations.push({
      type: 'time-series',
      title: 'Value Over Time',
      data: {
        mean: analytics.descriptive.mean,
        median: analytics.descriptive.median,
        min: analytics.descriptive.min,
        max: analytics.descriptive.max,
      },
      chartType: 'line',
    })
  }

  // Create distribution chart
  if (analytics?.distribution) {
    visualizations.push({
      type: 'distribution',
      title: 'Value Distribution',
      data: {
        quartiles: analytics.distribution.quartiles,
        outliers: analytics.distribution.outliers.length,
      },
      chartType: 'box-plot',
    })
  }

  // Create trend chart
  if (analytics?.trends) {
    visualizations.push({
      type: 'trend',
      title: 'Trend Analysis',
      data: {
        increasing: analytics.trends.increasing,
        decreasing: analytics.trends.decreasing,
      },
      chartType: 'bar',
    })
  }

  // Create insights summary
  if (insights?.keyFindings) {
    visualizations.push({
      type: 'insights',
      title: 'Key Insights',
      data: {
        findings: insights.keyFindings,
        recommendations: insights.recommendations,
      },
      chartType: 'text',
    })
  }

  // Store visualizations
  state.set('analytics-visualizations', {
    visualizations,
    createdAt: new Date().toISOString(),
  })

  await emit({
    topic: 'visualization.created',
    data: {
      visualizations,
      metadata: {
        analyticsSummary: {
          mean: analytics?.descriptive?.mean,
          totalRecords: analytics?.descriptive?.count,
        },
        insightsCount: insights?.keyFindings?.length || 0,
      },
    },
  })

  logger.info('Visualizations created', { count: visualizations.length })
}

