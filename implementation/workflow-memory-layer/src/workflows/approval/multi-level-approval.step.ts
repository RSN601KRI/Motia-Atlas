/**
 * Multi-Level Approval Workflow
 * Handles complex approval chains with multiple levels and conditions
 */

import type { ApiRouteConfig, Handlers } from 'motia'
import { z } from 'zod'
import { mem0EnhancedService } from '../../services/memory/mem0-enhanced.service'

export const config: ApiRouteConfig = {
  name: 'MultiLevelApproval',
  type: 'api',
  path: '/approval/request',
  method: 'POST',
  description: 'Initiates multi-level approval workflow',
  emits: ['approval.requested', 'approval.level1', 'approval.level2', 'approval.level3'],
  flows: ['approval-flow'],
  responseSchema: {
    200: z.object({
      requestId: z.string(),
      status: z.string(),
      currentLevel: z.number(),
      approvers: z.array(z.string()),
    }),
  },
}

export const handler: Handlers['MultiLevelApproval'] = async (req, { emit, logger, state }) => {
  const { 
    requestType, 
    amount, 
    requesterId, 
    description,
    priority = 'normal' 
  } = req.body || {}

  const requestId = `REQ-${Date.now()}-${Math.random().toString(36).substring(7)}`
  
  logger.info('Multi-level approval requested', { requestId, requestType, amount, requesterId })

  // Determine approval levels based on request
  let levels: Array<{ level: number; approvers: string[]; required: number; conditions?: any }> = []

  if (requestType === 'expense') {
    if (amount <= 1000) {
      levels = [
        { level: 1, approvers: ['manager1'], required: 1 },
      ]
    } else if (amount <= 10000) {
      levels = [
        { level: 1, approvers: ['manager1', 'manager2'], required: 1 },
        { level: 2, approvers: ['director1'], required: 1 },
      ]
    } else {
      levels = [
        { level: 1, approvers: ['manager1', 'manager2'], required: 1 },
        { level: 2, approvers: ['director1', 'director2'], required: 1 },
        { level: 3, approvers: ['vp1', 'vp2', 'ceo'], required: 2 }, // Requires 2 of 3
      ]
    }
  } else if (requestType === 'purchase') {
    levels = [
      { level: 1, approvers: ['procurement'], required: 1 },
      { level: 2, approvers: ['finance'], required: 1 },
      { level: 3, approvers: ['cfo'], required: 1 },
    ]
  } else {
    // Default approval chain
    levels = [
      { level: 1, approvers: ['manager1'], required: 1 },
    ]
  }

  // Store approval request
  const approvalRequest = {
    requestId,
    requestType,
    amount,
    requesterId,
    description,
    priority,
    levels,
    currentLevel: 1,
    status: 'pending',
    approvals: [],
    rejections: [],
    createdAt: new Date().toISOString(),
  }

  state.set(`approval-${requestId}`, approvalRequest)

  // Search for similar past approvals using memory
  try {
    const similarApprovals = await mem0EnhancedService.searchMemories(
      `${requestType} approval ${amount}`,
      { userId: requesterId, limit: 3 }
    )

    if (similarApprovals.length > 0) {
      logger.info('Found similar past approvals', {
        count: similarApprovals.length,
        insights: similarApprovals.map(m => m.memory),
      })
    }
  } catch (error) {
    logger.warn('Memory search failed', { error })
  }

  // Emit for first level approval
  await emit({
    topic: 'approval.level1',
    data: {
      requestId,
      level: 1,
      approvers: levels[0].approvers,
      required: levels[0].required,
      request: approvalRequest,
    },
  })

  return {
    status: 200,
    body: {
      requestId,
      status: 'pending',
      currentLevel: 1,
      approvers: levels[0].approvers,
      totalLevels: levels.length,
    },
  }
}

