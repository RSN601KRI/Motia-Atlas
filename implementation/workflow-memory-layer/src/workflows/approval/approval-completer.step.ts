/**
 * Approval Completer Step
 * Finalizes approval process and triggers downstream actions
 */

import type { EventConfig, Handlers } from 'motia'
import { mem0EnhancedService } from '../../services/memory/mem0-enhanced.service'

export const config: EventConfig = {
  name: 'ApprovalCompleter',
  type: 'event',
  subscribes: ['approval.completed', 'approval.auto-approved'],
  emits: ['approval.finalized', 'workflow.trigger'],
  flows: ['approval-flow'],
}

export const handler: Handlers['ApprovalCompleter'] = async (input, { emit, logger, state }) => {
  const { requestId, status, request } = input || {}
  
  logger.info('Completing approval process', { requestId, status })

  const approvalRequest = state.get(`approval-${requestId}`)
  if (!approvalRequest) {
    logger.error('Approval request not found', { requestId })
    return
  }

  // Finalize approval
  approvalRequest.status = status || 'approved'
  approvalRequest.completedAt = new Date().toISOString()
  approvalRequest.totalDuration = new Date(approvalRequest.completedAt).getTime() - 
    new Date(approvalRequest.createdAt).getTime()

  // Store final state
  state.set(`approval-${requestId}`, approvalRequest)

  // Store in memory for future reference
  try {
    await mem0EnhancedService.addMemory(
      `Approval ${requestId} completed with status ${status}. Type: ${approvalRequest.requestType}, Amount: ${approvalRequest.amount}, Duration: ${approvalRequest.totalDuration}ms, Levels: ${approvalRequest.levels.length}`,
      {
        userId: approvalRequest.requesterId,
        categories: ['approval', 'completion'],
        tags: [approvalRequest.requestType, status, 'completed'],
        metadata: {
          requestId,
          requestType: approvalRequest.requestType,
          amount: approvalRequest.amount,
          status,
          totalLevels: approvalRequest.levels.length,
          totalDuration: approvalRequest.totalDuration,
          approvals: approvalRequest.approvals,
        },
      }
    )
  } catch (error) {
    logger.warn('Failed to store completion in memory', { error })
  }

  // Trigger downstream workflows based on request type
  if (status === 'approved') {
    if (approvalRequest.requestType === 'expense') {
      await emit({
        topic: 'workflow.trigger',
        data: {
          workflow: 'expense-processing',
          requestId,
          request: approvalRequest,
        },
      })
    } else if (approvalRequest.requestType === 'purchase') {
      await emit({
        topic: 'workflow.trigger',
        data: {
          workflow: 'purchase-order',
          requestId,
          request: approvalRequest,
        },
      })
    }
  }

  await emit({
    topic: 'approval.finalized',
    data: {
      requestId,
      status,
      request: approvalRequest,
      summary: {
        totalLevels: approvalRequest.levels.length,
        totalApprovals: approvalRequest.approvals.length,
        totalDuration: approvalRequest.totalDuration,
        escalated: approvalRequest.escalated || false,
      },
    },
  })

  logger.info('Approval process completed', {
    requestId,
    status,
    duration: `${approvalRequest.totalDuration}ms`,
  })
}

