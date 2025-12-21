/**
 * Master Orchestrator Step
 * Entry point for the complete application workflow
 * Routes requests to appropriate subsystems
 */

import type { ApiRouteConfig, Handlers } from 'motia'
import { z } from 'zod'
import { mem0EnhancedService } from '../../services/memory/mem0-enhanced.service'

export const config: ApiRouteConfig = {
  name: 'MasterOrchestrator',
  type: 'api',
  path: '/master/execute',
  method: 'POST',
  description: 'Master orchestrator for complete application workflow',
  emits: [
    'master.request-received',
    'master.routed',
    'master.subsystem-triggered',
    'master.error-occurred',
  ],
  flows: ['master-application-flow'],
  responseSchema: {
    200: z.object({
      success: z.boolean(),
      workflowId: z.string(),
      subsystem: z.string(),
      executionId: z.string(),
      status: z.string(),
    }),
  },
}

export const handler: Handlers['MasterOrchestrator'] = async (req, { emit, logger, state }) => {
  const { 
    operation, 
    subsystem, 
    data, 
    userId,
    priority = 'normal',
    fallbackEnabled = true,
  } = req.body || {}

  const executionId = `exec-${Date.now()}-${Math.random().toString(36).substring(7)}`
  const workflowId = `workflow-${executionId}`

  logger.info('Master orchestrator received request', {
    executionId,
    operation,
    subsystem,
    userId,
    priority,
  })

  // Store master execution context
  state.set(`master-${executionId}`, {
    executionId,
    workflowId,
    operation,
    subsystem,
    userId,
    priority,
    startedAt: new Date().toISOString(),
    status: 'initiating',
    fallbackEnabled,
  })

  await emit({
    topic: 'master.request-received',
    data: {
      executionId,
      workflowId,
      operation,
      subsystem,
      data,
      userId,
      priority,
    },
  })

  try {
    // Search memory for similar past executions
    let memoryInsights: any[] = []
    if (userId) {
      try {
        memoryInsights = await mem0EnhancedService.searchMemories(
          `${operation} ${subsystem}`,
          { userId, limit: 3 }
        )
        
        if (memoryInsights.length > 0) {
          logger.info('Found memory insights', {
            count: memoryInsights.length,
            insights: memoryInsights.map(m => m.memory),
          })
        }
      } catch (error) {
        logger.warn('Memory search failed', { error })
      }
    }

    // Route to appropriate subsystem
    const routing = determineRouting(subsystem, operation, data, memoryInsights)
    
    state.set(`master-${executionId}`, {
      ...state.get(`master-${executionId}`),
      routing,
      status: 'routing',
    })

    await emit({
      topic: 'master.routed',
      data: {
        executionId,
        workflowId,
        routing,
        memoryInsights: memoryInsights.length,
      },
    })

    // Trigger appropriate subsystem
    await emit({
      topic: `subsystem.${routing.subsystem}.trigger`,
      data: {
        executionId,
        workflowId,
        operation: routing.operation,
        data,
        userId,
        priority,
        routing,
        memoryInsights,
        fallbackEnabled,
      },
    })

    await emit({
      topic: 'master.subsystem-triggered',
      data: {
        executionId,
        subsystem: routing.subsystem,
        operation: routing.operation,
      },
    })

    return {
      status: 200,
      body: {
        success: true,
        workflowId,
        subsystem: routing.subsystem,
        executionId,
        status: 'initiated',
        routing,
      },
    }
  } catch (error) {
    logger.error('Master orchestrator error', { error, executionId })

    await emit({
      topic: 'master.error-occurred',
      data: {
        executionId,
        workflowId,
        error: error instanceof Error ? error.message : 'Unknown error',
        subsystem,
        operation,
      },
    })

    // Fallback to error recovery
    if (fallbackEnabled) {
      await emit({
        topic: 'error.occurred',
        data: {
          error,
          context: {
            executionId,
            workflowId,
            subsystem,
            operation,
            userId,
          },
          recovery: 'master-fallback',
        },
      })
    }

    return {
      status: 500,
      body: {
        success: false,
        workflowId,
        executionId,
        error: error instanceof Error ? error.message : 'Unknown error',
      },
    }
  }
}

function determineRouting(
  subsystem: string,
  operation: string,
  data: any,
  memoryInsights: any[]
): { subsystem: string; operation: string; steps: string[]; parallel: boolean } {
  // Use memory insights to inform routing
  if (memoryInsights.length > 0) {
    const topInsight = memoryInsights[0]
    const metadata = topInsight.metadata || {}
    if (metadata.preferredSubsystem) {
      subsystem = metadata.preferredSubsystem
    }
  }

  // Determine routing based on subsystem and operation
  const routingMap: Record<string, any> = {
    'data-pipeline': {
      subsystem: 'data-pipeline',
      operation: 'process',
      steps: ['source', 'processing', 'validation', 'reporting'],
      parallel: false,
    },
    'approval': {
      subsystem: 'approval',
      operation: 'request',
      steps: ['validate', 'route', 'notify', 'process', 'escalate', 'complete'],
      parallel: false,
    },
    'integration': {
      subsystem: 'integration',
      operation: 'orchestrate',
      steps: ['validate', 'execute', 'transform', 'aggregate', 'notify'],
      parallel: true,
    },
    'analytics': {
      subsystem: 'analytics',
      operation: 'analyze',
      steps: ['collect', 'preprocess', 'analyze', 'visualize', 'report'],
      parallel: false,
    },
    'order': {
      subsystem: 'order',
      operation: 'process',
      steps: ['validate', 'inventory', 'payment', 'fulfillment', 'notification'],
      parallel: false,
    },
    'user': {
      subsystem: 'user',
      operation: 'manage',
      steps: ['authenticate', 'authorize', 'profile', 'preferences', 'activity'],
      parallel: false,
    },
  }

  return routingMap[subsystem] || {
    subsystem: 'default',
    operation,
    steps: ['process'],
    parallel: false,
  }
}

