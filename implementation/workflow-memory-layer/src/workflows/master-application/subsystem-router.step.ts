/**
 * Subsystem Router Step
 * Routes requests to appropriate subsystem handlers
 */

import type { EventConfig, Handlers } from 'motia'

export const config: EventConfig = {
  name: 'SubsystemRouter',
  type: 'event',
  subscribes: ['security.verified', 'master.routed'],
  emits: [
    'subsystem.data-pipeline.trigger',
    'subsystem.approval.trigger',
    'subsystem.integration.trigger',
    'subsystem.analytics.trigger',
    'subsystem.order.trigger',
    'subsystem.user.trigger',
    'subsystem.payment.trigger',
    'subsystem.notification.trigger',
  ],
  flows: ['master-application-flow'],
}

export const handler: Handlers['SubsystemRouter'] = async (input, { emit, logger, state }) => {
  const { executionId, workflowId, subsystem, operation, data, routing } = input || {}
  
  logger.info('Routing to subsystem', { executionId, subsystem, operation })

  // Store routing decision
  state.set(`routing-${executionId}`, {
    executionId,
    subsystem,
    operation,
    routedAt: new Date().toISOString(),
  })

  // Route to appropriate subsystem
  const routingData = {
    executionId,
    workflowId,
    operation,
    data,
    userId: input.userId,
    priority: input.priority,
    routing: routing || {},
    memoryInsights: input.memoryInsights || [],
    fallbackEnabled: input.fallbackEnabled !== false,
  }

  switch (subsystem) {
    case 'data-pipeline':
      await emit({
        topic: 'subsystem.data-pipeline.trigger',
        data: routingData,
      })
      break

    case 'approval':
      await emit({
        topic: 'subsystem.approval.trigger',
        data: routingData,
      })
      break

    case 'integration':
      await emit({
        topic: 'subsystem.integration.trigger',
        data: routingData,
      })
      break

    case 'analytics':
      await emit({
        topic: 'subsystem.analytics.trigger',
        data: routingData,
      })
      break

    case 'order':
      await emit({
        topic: 'subsystem.order.trigger',
        data: routingData,
      })
      break

    case 'user':
      await emit({
        topic: 'subsystem.user.trigger',
        data: routingData,
      })
      break

    case 'payment':
      await emit({
        topic: 'subsystem.payment.trigger',
        data: routingData,
      })
      break

    case 'notification':
      await emit({
        topic: 'subsystem.notification.trigger',
        data: routingData,
      })
      break

    default:
      logger.error('Unknown subsystem', { subsystem, executionId })
      await emit({
        topic: 'error.occurred',
        data: {
          error: new Error(`Unknown subsystem: ${subsystem}`),
          context: {
            executionId,
            workflowId,
            subsystem,
            operation,
          },
        },
      })
  }

  logger.info('Routed to subsystem', { executionId, subsystem })
}

