/**
 * Approval Escalator Step
 * Handles escalation when approvals are delayed
 */

import type { EventConfig, Handlers } from 'motia'

export const config: EventConfig = {
  name: 'ApprovalEscalator',
  type: 'event',
  subscribes: ['approval.escalated', 'approval.timeout'],
  emits: ['approval.escalated-level', 'approval.auto-approved'],
  flows: ['approval-flow'],
}

export const handler: Handlers['ApprovalEscalator'] = async (input, { emit, logger, state }) => {
  const { requestId, reason, approvers, level, request } = input || {}
  
  logger.info('Handling approval escalation', { requestId, reason, level })

  const approvalRequest = state.get(`approval-${requestId}`)
  if (!approvalRequest) {
    logger.error('Approval request not found for escalation', { requestId })
    return
  }

  // Check escalation rules
  const escalationRules = {
    timeout: 24 * 60 * 60 * 1000, // 24 hours
    autoApproveThreshold: 48 * 60 * 60 * 1000, // 48 hours
  }

  const createdAt = new Date(approvalRequest.createdAt)
  const timeSinceCreation = Date.now() - createdAt.getTime()

  // Auto-approve if too much time has passed (for low-value requests)
  if (timeSinceCreation > escalationRules.autoApproveThreshold && approvalRequest.amount < 1000) {
    logger.info('Auto-approving due to timeout', { requestId, timeSinceCreation })
    
    approvalRequest.status = 'auto-approved'
    approvalRequest.autoApprovedAt = new Date().toISOString()
    approvalRequest.autoApprovalReason = 'Timeout auto-approval for low-value request'
    state.set(`approval-${requestId}`, approvalRequest)

    await emit({
      topic: 'approval.auto-approved',
      data: {
        requestId,
        reason: 'Timeout auto-approval',
        request: approvalRequest,
      },
    })
    return
  }

  // Escalate to next level
  const currentLevel = approvalRequest.currentLevel || 1
  const nextLevel = currentLevel + 1
  const nextLevelConfig = approvalRequest.levels.find((l: any) => l.level === nextLevel)

  if (nextLevelConfig) {
    approvalRequest.currentLevel = nextLevel
    approvalRequest.escalated = true
    approvalRequest.escalationHistory = approvalRequest.escalationHistory || []
    approvalRequest.escalationHistory.push({
      fromLevel: currentLevel,
      toLevel: nextLevel,
      reason,
      timestamp: new Date().toISOString(),
    })
    state.set(`approval-${requestId}`, approvalRequest)

    await emit({
      topic: `approval.level${nextLevel}`,
      data: {
        requestId,
        level: nextLevel,
        approvers: nextLevelConfig.approvers,
        required: nextLevelConfig.required,
        request: approvalRequest,
        escalated: true,
      },
    })

    await emit({
      topic: 'approval.escalated-level',
      data: {
        requestId,
        fromLevel: currentLevel,
        toLevel: nextLevel,
        reason,
      },
    })

    logger.info('Approval escalated to next level', { requestId, fromLevel: currentLevel, toLevel: nextLevel })
  } else {
    // No more levels, escalate to admin
    logger.warn('No more approval levels, escalating to admin', { requestId })
    
    await emit({
      topic: 'approval.escalated-level',
      data: {
        requestId,
        fromLevel: currentLevel,
        toLevel: 'admin',
        reason: 'Maximum escalation level reached',
      },
    })
  }
}

