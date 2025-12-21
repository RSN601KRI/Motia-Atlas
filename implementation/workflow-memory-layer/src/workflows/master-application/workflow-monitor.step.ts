/**
 * Workflow Monitor Step
 * Monitors all workflow executions and tracks metrics
 */

import type { EventConfig, Handlers } from 'motia'

export const config: EventConfig = {
  name: 'WorkflowMonitor',
  type: 'event',
  subscribes: [
    'master.request-received',
    'master.subsystem-triggered',
    'order.completed',
    'order.failed',
    'payment.completed',
    'payment.failed',
    'approval.completed',
    'approval.rejected',
    'error.resolved',
    'fallback.activated',
  ],
  emits: ['monitoring.metrics-updated', 'monitoring.alert'],
  flows: ['master-application-flow'],
}

export const handler: Handlers['WorkflowMonitor'] = async (input, { emit, logger, state }) => {
  const { executionId, workflowId, subsystem, status, error } = input || {}
  
  logger.info('Monitoring workflow', { executionId, subsystem, status })

  // Get or create monitoring data
  const monitoringKey = 'workflow-monitoring'
  let monitoring = state.get(monitoringKey) || {
    totalExecutions: 0,
    successful: 0,
    failed: 0,
    bySubsystem: {} as Record<string, any>,
    byStatus: {} as Record<string, number>,
    errorRate: 0,
    averageDuration: 0,
    lastUpdated: new Date().toISOString(),
  }

  // Update metrics
  monitoring.totalExecutions++
  
  if (status === 'completed' || status === 'success') {
    monitoring.successful++
  } else if (status === 'failed' || error) {
    monitoring.failed++
  }

  // Update by subsystem
  if (subsystem) {
    if (!monitoring.bySubsystem[subsystem]) {
      monitoring.bySubsystem[subsystem] = {
        total: 0,
        successful: 0,
        failed: 0,
      }
    }
    monitoring.bySubsystem[subsystem].total++
    if (status === 'completed' || status === 'success') {
      monitoring.bySubsystem[subsystem].successful++
    } else if (status === 'failed' || error) {
      monitoring.bySubsystem[subsystem].failed++
    }
  }

  // Update by status
  if (status) {
    monitoring.byStatus[status] = (monitoring.byStatus[status] || 0) + 1
  }

  // Calculate error rate
  monitoring.errorRate = monitoring.totalExecutions > 0
    ? (monitoring.failed / monitoring.totalExecutions) * 100
    : 0

  monitoring.lastUpdated = new Date().toISOString()

  // Store updated monitoring data
  state.set(monitoringKey, monitoring)

  // Check for alerts
  if (monitoring.errorRate > 10) {
    await emit({
      topic: 'monitoring.alert',
      data: {
        type: 'high-error-rate',
        errorRate: monitoring.errorRate,
        threshold: 10,
        monitoring,
      },
    })
  }

  if (monitoring.failed > 0 && monitoring.failed % 10 === 0) {
    await emit({
      topic: 'monitoring.alert',
      data: {
        type: 'failure-milestone',
        failedCount: monitoring.failed,
        monitoring,
      },
    })
  }

  await emit({
    topic: 'monitoring.metrics-updated',
    data: monitoring,
  })

  logger.info('Monitoring updated', {
    totalExecutions: monitoring.totalExecutions,
    errorRate: monitoring.errorRate.toFixed(2) + '%',
  })
}

