/**
 * Audit Logger Step
 * Logs all critical operations for audit trail
 */

import type { EventConfig, Handlers } from 'motia'

export const config: EventConfig = {
  name: 'AuditLogger',
  type: 'event',
  subscribes: [
    'master.request-received',
    'security.verified',
    'security.failed',
    'order.completed',
    'order.failed',
    'payment.completed',
    'payment.failed',
    'approval.completed',
    'approval.rejected',
    'error.occurred',
    'fallback.activated',
  ],
  emits: ['audit.logged'],
  flows: ['master-application-flow'],
}

export const handler: Handlers['AuditLogger'] = async (input, { emit, logger, state }) => {
  const { 
    executionId, 
    workflowId, 
    userId, 
    operation, 
    subsystem,
    status,
    error,
  } = input || {}
  
  logger.info('Logging audit event', { executionId, operation, subsystem })

  const auditLog = {
    auditId: `AUDIT-${Date.now()}-${Math.random().toString(36).substring(7)}`,
    timestamp: new Date().toISOString(),
    executionId,
    workflowId,
    userId: userId || 'system',
    operation,
    subsystem,
    status: status || (error ? 'failed' : 'success'),
    error: error instanceof Error ? error.message : error,
    metadata: {
      ip: input.ip || 'unknown',
      userAgent: input.userAgent || 'unknown',
      ...input.metadata,
    },
  }

  // Store audit log
  const auditLogs = state.get('audit-logs') || []
  auditLogs.push(auditLog)
  
  // Keep only last 1000 logs
  if (auditLogs.length > 1000) {
    auditLogs.shift()
  }
  
  state.set('audit-logs', auditLogs)

  await emit({
    topic: 'audit.logged',
    data: auditLog,
  })

  logger.info('Audit log created', { auditId: auditLog.auditId, operation, subsystem })
}

