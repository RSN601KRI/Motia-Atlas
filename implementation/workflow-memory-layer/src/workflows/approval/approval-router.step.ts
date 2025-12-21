/**
 * Approval Router Step
 * Routes approval to appropriate approvers based on rules
 */

import type { EventConfig, Handlers } from 'motia'
import { mem0EnhancedService } from '../../services/memory/mem0-enhanced.service'

export const config: EventConfig = {
  name: 'ApprovalRouter',
  type: 'event',
  subscribes: ['approval.validated'],
  emits: ['approval.routed', 'approval.level1', 'approval.escalated'],
  flows: ['approval-flow'],
}

export const handler: Handlers['ApprovalRouter'] = async (input, { emit, logger, state }) => {
  const { requestId, requestType, amount, requesterId, priority } = input || {}
  
  logger.info('Routing approval request', { requestId, requestType, amount })

  // Get approval request from state
  const approvalRequest = state.get(`approval-${requestId}`)
  if (!approvalRequest) {
    logger.error('Approval request not found', { requestId })
    return
  }

  // Check for urgent/priority routing
  if (priority === 'urgent' || priority === 'critical') {
    // Route to senior approvers directly
    await emit({
      topic: 'approval.escalated',
      data: {
        requestId,
        reason: 'Priority routing',
        approvers: ['director1', 'vp1'],
        level: 1,
        request: approvalRequest,
      },
    })
    return
  }

  // Use memory to find best approvers based on past decisions
  let suggestedApprovers: string[] = []
  try {
    const pastApprovals = await mem0EnhancedService.searchMemories(
      `${requestType} approval similar amount ${Math.floor(amount / 1000) * 1000}`,
      { userId: requesterId, limit: 3 }
    )

    if (pastApprovals.length > 0) {
      // Extract approvers from past successful approvals
      const approverPatterns = pastApprovals
        .map((m: any) => m.metadata?.approvers || [])
        .flat()
        .filter((a: string) => a)
      
      if (approverPatterns.length > 0) {
        suggestedApprovers = [...new Set(approverPatterns)]
        logger.info('Found approver patterns from memory', { suggestedApprovers })
      }
    }
  } catch (error) {
    logger.warn('Memory search failed during routing', { error })
  }

  // Determine routing based on amount and type
  const levels = approvalRequest.levels || []
  if (levels.length === 0) {
    logger.error('No approval levels configured', { requestId })
    return
  }

  const firstLevel = levels[0]
  const approvers = suggestedApprovers.length > 0 
    ? suggestedApprovers.slice(0, firstLevel.approvers.length)
    : firstLevel.approvers

  // Store routing decision
  state.set(`approval-routing-${requestId}`, {
    requestId,
    routedTo: approvers,
    level: 1,
    routingStrategy: suggestedApprovers.length > 0 ? 'memory-based' : 'default',
    routedAt: new Date().toISOString(),
  })

  await emit({
    topic: 'approval.level1',
    data: {
      requestId,
      level: 1,
      approvers,
      required: firstLevel.required,
      request: approvalRequest,
    },
  })

  await emit({
    topic: 'approval.routed',
    data: {
      requestId,
      level: 1,
      approvers,
      routingStrategy: suggestedApprovers.length > 0 ? 'memory-based' : 'default',
    },
  })

  logger.info('Approval routed', { requestId, approvers, level: 1 })
}

