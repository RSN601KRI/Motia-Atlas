/**
 * Approval Processor Step
 * Processes approval decisions at each level
 */

import type { EventConfig, Handlers } from 'motia'
import { mem0EnhancedService } from '../../services/memory/mem0-enhanced.service'

export const config: EventConfig = {
  name: 'ApprovalProcessor',
  type: 'event',
  subscribes: ['approval.level1', 'approval.level2', 'approval.level3', 'approval.decision'],
  emits: ['approval.approved', 'approval.rejected', 'approval.next-level', 'approval.completed'],
  flows: ['approval-flow'],
}

export const handler: Handlers['ApprovalProcessor'] = async (input, { emit, logger, state }) => {
  const { requestId, level, approver, decision, comment } = input || {}
  
  logger.info('Processing approval decision', { requestId, level, approver, decision })

  // Get approval request from state
  const approvalKey = `approval-${requestId}`
  const approvalRequest = state.get(approvalKey)
  
  if (!approvalRequest) {
    logger.error('Approval request not found', { requestId })
    return
  }

  // Record decision
  if (decision === 'approve') {
    approvalRequest.approvals.push({
      level,
      approver,
      comment,
      timestamp: new Date().toISOString(),
    })
  } else if (decision === 'reject') {
    approvalRequest.rejections.push({
      level,
      approver,
      comment,
      timestamp: new Date().toISOString(),
    })
  }

  // Check if current level is complete
  const currentLevelConfig = approvalRequest.levels.find((l: any) => l.level === level)
  if (!currentLevelConfig) {
    logger.error('Level configuration not found', { requestId, level })
    return
  }

  const approvalsAtLevel = approvalRequest.approvals.filter((a: any) => a.level === level).length
  const rejectionsAtLevel = approvalRequest.rejections.filter((r: any) => r.level === level).length

  // Check if rejected
  if (rejectionsAtLevel > 0) {
    approvalRequest.status = 'rejected'
    approvalRequest.rejectedAt = new Date().toISOString()
    
    state.set(approvalKey, approvalRequest)

    // Store rejection in memory
    try {
      await mem0EnhancedService.addMemory(
        `Approval request ${requestId} was rejected at level ${level} by ${approver}. Reason: ${comment || 'No reason provided'}`,
        {
          userId: approvalRequest.requesterId,
          categories: ['approval', 'rejection'],
          tags: [approvalRequest.requestType, `level-${level}`],
          metadata: {
            requestId,
            requestType: approvalRequest.requestType,
            amount: approvalRequest.amount,
            level,
            approver,
          },
        }
      )
    } catch (error) {
      logger.warn('Failed to store rejection in memory', { error })
    }

    await emit({
      topic: 'approval.rejected',
      data: {
        requestId,
        level,
        approver,
        comment,
        request: approvalRequest,
      },
    })

    return
  }

  // Check if level is complete (enough approvals)
  if (approvalsAtLevel >= currentLevelConfig.required) {
    // Check if there are more levels
    const nextLevel = level + 1
    const nextLevelConfig = approvalRequest.levels.find((l: any) => l.level === nextLevel)

    if (nextLevelConfig) {
      // Move to next level
      approvalRequest.currentLevel = nextLevel
      state.set(approvalKey, approvalRequest)

      await emit({
        topic: `approval.level${nextLevel}`,
        data: {
          requestId,
          level: nextLevel,
          approvers: nextLevelConfig.approvers,
          required: nextLevelConfig.required,
          request: approvalRequest,
        },
      })

      logger.info('Approval moved to next level', { requestId, level: nextLevel })
    } else {
      // All levels approved
      approvalRequest.status = 'approved'
      approvalRequest.approvedAt = new Date().toISOString()
      state.set(approvalKey, approvalRequest)

      // Store approval in memory
      try {
        await mem0EnhancedService.addMemory(
          `Approval request ${requestId} was fully approved. Type: ${approvalRequest.requestType}, Amount: ${approvalRequest.amount}`,
          {
            userId: approvalRequest.requesterId,
            categories: ['approval', 'success'],
            tags: [approvalRequest.requestType, 'completed'],
            metadata: {
              requestId,
              requestType: approvalRequest.requestType,
              amount: approvalRequest.amount,
              totalLevels: approvalRequest.levels.length,
            },
          }
        )
      } catch (error) {
        logger.warn('Failed to store approval in memory', { error })
      }

      await emit({
        topic: 'approval.completed',
        data: {
          requestId,
          status: 'approved',
          request: approvalRequest,
        },
      })

      logger.info('Approval completed successfully', { requestId })
    }
  } else {
    // Level not complete yet, wait for more approvals
    state.set(approvalKey, approvalRequest)
    logger.info('Waiting for more approvals', {
      requestId,
      level,
      current: approvalsAtLevel,
      required: currentLevelConfig.required,
    })
  }
}

