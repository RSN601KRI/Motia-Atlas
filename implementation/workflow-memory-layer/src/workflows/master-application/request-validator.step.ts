/**
 * Request Validator Step
 * Validates all incoming requests with comprehensive checks
 */

import type { EventConfig, Handlers } from 'motia'
import { z } from 'zod'

const RequestSchema = z.object({
  operation: z.string().min(1),
  subsystem: z.string().min(1),
  data: z.any().optional(),
  userId: z.string().min(1),
  priority: z.enum(['low', 'normal', 'high', 'urgent', 'critical']).optional(),
})

export const config: EventConfig = {
  name: 'RequestValidator',
  type: 'event',
  subscribes: ['master.request-received'],
  emits: ['request.validated', 'request.validation-failed'],
  flows: ['master-application-flow'],
}

export const handler: Handlers['RequestValidator'] = async (input, { emit, logger, state }) => {
  const { executionId, workflowId, operation, subsystem, data, userId } = input || {}
  
  logger.info('Validating request', { executionId, operation, subsystem })

  try {
    // Validate request structure
    const validated = RequestSchema.parse({
      operation,
      subsystem,
      data,
      userId,
      priority: input.priority,
    })

    // Additional business validations
    const errors: string[] = []
    const warnings: string[] = []

    // Validate subsystem exists
    const validSubsystems = [
      'data-pipeline',
      'approval',
      'integration',
      'analytics',
      'order',
      'user',
      'payment',
      'notification',
    ]
    if (!validSubsystems.includes(subsystem)) {
      errors.push(`Invalid subsystem: ${subsystem}`)
    }

    // Validate operation for subsystem
    const subsystemOperations: Record<string, string[]> = {
      'data-pipeline': ['process', 'extract', 'transform', 'load'],
      'approval': ['request', 'approve', 'reject', 'escalate'],
      'integration': ['orchestrate', 'call', 'aggregate'],
      'analytics': ['analyze', 'report', 'visualize'],
      'order': ['create', 'process', 'fulfill', 'cancel'],
      'user': ['create', 'update', 'authenticate', 'authorize'],
    }

    const validOps = subsystemOperations[subsystem] || []
    if (validOps.length > 0 && !validOps.includes(operation)) {
      warnings.push(`Operation ${operation} may not be standard for subsystem ${subsystem}`)
    }

    // Validate data based on operation
    if (data) {
      if (subsystem === 'order' && operation === 'create') {
        if (!data.items || !Array.isArray(data.items) || data.items.length === 0) {
          errors.push('Order must have at least one item')
        }
        if (!data.customerId) {
          errors.push('Order must have customer ID')
        }
      }

      if (subsystem === 'payment' && operation === 'process') {
        if (!data.amount || data.amount <= 0) {
          errors.push('Payment amount must be positive')
        }
        if (!data.paymentMethod) {
          errors.push('Payment method is required')
        }
      }
    }

    if (errors.length > 0) {
      await emit({
        topic: 'request.validation-failed',
        data: {
          executionId,
          workflowId,
          errors,
          warnings,
          timestamp: new Date().toISOString(),
        },
      })
      return
    }

    // Store validation result
    state.set(`validation-${executionId}`, {
      executionId,
      validated: true,
      warnings,
      validatedAt: new Date().toISOString(),
    })

    await emit({
      topic: 'request.validated',
      data: {
        executionId,
        workflowId,
        ...validated,
        warnings,
      },
    })

    logger.info('Request validated', { executionId, warnings: warnings.length })
  } catch (error) {
    if (error instanceof z.ZodError) {
      await emit({
        topic: 'request.validation-failed',
        data: {
          executionId,
          workflowId,
          errors: error.errors.map(e => `${e.path.join('.')}: ${e.message}`),
          timestamp: new Date().toISOString(),
        },
      })
    } else {
      throw error
    }
  }
}

