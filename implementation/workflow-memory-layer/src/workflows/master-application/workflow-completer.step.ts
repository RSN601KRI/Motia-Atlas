/**
 * Workflow Completer Step
 * Finalizes workflow execution and generates summary
 */

import type { EventConfig, Handlers } from 'motia'
import { mem0EnhancedService } from '../../services/memory/mem0-enhanced.service'

export const config: EventConfig = {
  name: 'WorkflowCompleter',
  type: 'event',
  subscribes: [
    'order.completed',
    'payment.completed',
    'approval.completed',
    'orchestration.complete',
    'report.generated',
    'error.resolved',
  ],
  emits: ['workflow.completed', 'workflow.summary'],
  flows: ['master-application-flow'],
}

export const handler: Handlers['WorkflowCompleter'] = async (input, { emit, logger, state }) => {
  const { executionId, workflowId, subsystem, status } = input || {}
  
  logger.info('Completing workflow', { executionId, workflowId, subsystem, status })

  // Get all workflow data from state
  const masterData = state.get(`master-${executionId}`) || {}
  const validationData = state.get(`validation-${executionId}`) || {}
  const securityData = state.get(`security-${executionId}`) || {}
  const routingData = state.get(`routing-${executionId}`) || {}

  const startedAt = masterData.startedAt ? new Date(masterData.startedAt) : new Date()
  const completedAt = new Date()
  const duration = completedAt.getTime() - startedAt.getTime()

  // Generate comprehensive summary
  const summary = {
    executionId,
    workflowId,
    subsystem: subsystem || masterData.subsystem,
    status: status || 'completed',
    duration,
    startedAt: masterData.startedAt,
    completedAt: completedAt.toISOString(),
    steps: {
      validation: validationData.validated ? 'passed' : 'skipped',
      security: securityData.authenticated && securityData.authorized ? 'passed' : 'failed',
      routing: routingData.subsystem ? 'completed' : 'skipped',
      execution: status || 'completed',
    },
    metrics: {
      totalSteps: Object.keys({
        ...validationData,
        ...securityData,
        ...routingData,
      }).length,
      successfulSteps: Object.values({
        validation: validationData.validated,
        security: securityData.authenticated && securityData.authorized,
        routing: !!routingData.subsystem,
        execution: status === 'completed' || status === 'success',
      }).filter(Boolean).length,
    },
    data: {
      orderId: input.orderId,
      paymentId: input.paymentId,
      requestId: input.requestId,
      reportId: input.reportId,
    },
  }

  // Store summary
  state.set(`workflow-summary-${executionId}`, summary)

  // Store in memory
  try {
    await mem0EnhancedService.addMemory(
      `Workflow ${workflowId} completed. Subsystem: ${summary.subsystem}, Status: ${summary.status}, Duration: ${duration}ms, Steps: ${summary.metrics.successfulSteps}/${summary.metrics.totalSteps}`,
      {
        userId: masterData.userId || 'system',
        categories: ['workflow', 'execution'],
        tags: [summary.subsystem, summary.status, 'completed'],
        metadata: {
          executionId,
          workflowId,
          subsystem: summary.subsystem,
          status: summary.status,
          duration,
          steps: summary.metrics,
        },
      }
    )
  } catch (error) {
    logger.warn('Failed to store workflow summary in memory', { error })
  }

  await emit({
    topic: 'workflow.completed',
    data: summary,
  })

  await emit({
    topic: 'workflow.summary',
    data: summary,
  })

  logger.info('Workflow completed', {
    executionId,
    workflowId,
    subsystem: summary.subsystem,
    status: summary.status,
    duration: `${duration}ms`,
    steps: `${summary.metrics.successfulSteps}/${summary.metrics.totalSteps}`,
  })
}

