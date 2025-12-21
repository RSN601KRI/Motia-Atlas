/**
 * Approval Validator Step
 * Validates approval request before routing
 */

import type { EventConfig, Handlers } from 'motia'
import { mem0EnhancedService } from '../../services/memory/mem0-enhanced.service'

export const config: EventConfig = {
  name: 'ApprovalValidator',
  type: 'event',
  subscribes: ['approval.requested'],
  emits: ['approval.validated', 'approval.validation-failed'],
  flows: ['approval-flow'],
}

export const handler: Handlers['ApprovalValidator'] = async (input, { emit, logger, state }) => {
  const { requestId, requestType, amount, requesterId } = input || {}
  
  logger.info('Validating approval request', { requestId, requestType, amount })

  const errors: string[] = []
  const warnings: string[] = []

  // Validation rules
  if (!requestId) errors.push('Request ID is required')
  if (!requestType) errors.push('Request type is required')
  if (amount === undefined || amount === null) errors.push('Amount is required')
  if (amount < 0) errors.push('Amount cannot be negative')
  if (!requesterId) errors.push('Requester ID is required')

  // Business rule validations
  if (requestType === 'expense' && amount > 100000) {
    warnings.push('Expense exceeds normal threshold, may require special approval')
  }

  // Check for duplicate requests using memory
  try {
    const similarRequests = await mem0EnhancedService.searchMemories(
      `approval request ${requestType} ${amount} ${requesterId}`,
      { userId: requesterId, limit: 5 }
    )

    const recentDuplicates = similarRequests.filter((m: any) => {
      const metadata = m.metadata || {}
      const requestDate = metadata.timestamp ? new Date(metadata.timestamp) : null
      if (!requestDate) return false
      const hoursAgo = (Date.now() - requestDate.getTime()) / (1000 * 60 * 60)
      return hoursAgo < 24 // Within 24 hours
    })

    if (recentDuplicates.length > 0) {
      warnings.push(`Found ${recentDuplicates.length} similar recent requests`)
    }
  } catch (error) {
    logger.warn('Memory search failed during validation', { error })
  }

  if (errors.length > 0) {
    await emit({
      topic: 'approval.validation-failed',
      data: {
        requestId,
        errors,
        timestamp: new Date().toISOString(),
      },
    })
    return
  }

  // Store validation result
  state.set(`approval-validation-${requestId}`, {
    requestId,
    validated: true,
    warnings,
    validatedAt: new Date().toISOString(),
  })

  await emit({
    topic: 'approval.validated',
    data: {
      requestId,
      warnings,
      ...input,
    },
  })

  logger.info('Approval request validated', { requestId, warnings: warnings.length })
}

