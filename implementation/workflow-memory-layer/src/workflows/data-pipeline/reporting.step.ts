/**
 * Reporting Step
 * Generates and presents finished reports
 */

import type { EventConfig, Handlers } from 'motia'

export const config: EventConfig = {
  name: 'Reporting',
  type: 'event',
  subscribes: ['data.validated', 'data.processed'],
  emits: ['report.generated'],
  flows: ['data-pipeline-flow'],
}

export const handler: Handlers['Reporting'] = async (input, { emit, logger, state }) => {
  const { validated, processed, aggregations, source } = input || {}
  
  logger.info('Generating report', { source })

  // Get all pipeline data from state
  const sourceData = state.get('data-source') || {}
  const processingData = state.get('data-processing') || {}
  const validationData = state.get('data-validation') || {}

  // Generate comprehensive report
  const report = {
    summary: {
      source: source || sourceData.source,
      totalRecords: sourceData.recordCount || 0,
      processedRecords: processingData.processedCount || (processed || []).length,
      validatedRecords: validationData.validatedCount || (validated || []).length,
      errorCount: validationData.errorCount || 0,
      validationRate: validationData.validationRate || 0,
    },
    aggregations: aggregations || processingData.aggregations || {},
    quality: {
      validationRate: validationData.validationRate || 0,
      errorRate: sourceData.recordCount > 0
        ? ((validationData.errorCount || 0) / sourceData.recordCount) * 100
        : 0,
      completeness: validationData.validatedCount > 0
        ? ((validated || []).length / (validationData.validatedCount || 1)) * 100
        : 0,
    },
    timeline: {
      fetchedAt: sourceData.fetchedAt,
      processedAt: processingData.processedAt,
      validatedAt: validationData.validatedAt,
      reportedAt: new Date().toISOString(),
    },
    metadata: {
      sourceType: sourceData.sourceType,
      transformations: processingData.transformations || [],
    },
  }

  // Store report
  state.set('report', report)

  // Emit report
  await emit({
    topic: 'report.generated',
    data: report,
  })

  logger.info('Report generated successfully', {
    totalRecords: report.summary.totalRecords,
    validatedRecords: report.summary.validatedRecords,
    validationRate: report.quality.validationRate.toFixed(2) + '%',
  })

  return report
}

