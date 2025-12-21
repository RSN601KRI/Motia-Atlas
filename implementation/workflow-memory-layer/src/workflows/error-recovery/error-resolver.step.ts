/**
 * Error Resolver Step
 * Finalizes error resolution and updates workflow state
 */

import type { EventConfig, Handlers } from 'motia'
import { mem0EnhancedService } from '../../services/memory/mem0-enhanced.service'

export const config: EventConfig = {
  name: 'ErrorResolver',
  type: 'event',
  subscribes: ['error.recovered', 'retry.succeeded', 'error.escalated'],
  emits: ['error.resolved', 'workflow.resumed'],
  flows: ['error-recovery-flow'],
}

export const handler: Handlers['ErrorResolver'] = async (input, { emit, logger, state }) => {
  const { error, recovery, context, retryCount } = input || {}
  
  logger.info('Resolving error', { recovery, retryCount })

  const resolution = {
    error: error instanceof Error ? error.message : String(error),
    recovery,
    resolvedAt: new Date().toISOString(),
    retryCount: retryCount || 0,
    context,
    resolution: recovery === 'retry' ? 'retry-succeeded' : recovery,
  }

  // Store resolution
  const resolutions = state.get('error-resolutions') || []
  resolutions.push(resolution)
  state.set('error-resolutions', resolutions)

  // Store in memory for learning
  try {
    await mem0EnhancedService.addMemory(
      `Error resolved using ${recovery} strategy. Error: ${resolution.error}. Retry count: ${retryCount || 0}`,
      {
        userId: context?.userId || 'system',
        categories: ['error', 'resolution'],
        tags: [recovery, context?.category || 'general'],
        metadata: {
          error: resolution.error,
          recovery,
          retryCount: retryCount || 0,
          context: context?.category,
        },
      }
    )
  } catch (error) {
    logger.warn('Failed to store resolution in memory', { error })
  }

  // Resume workflow if applicable
  if (recovery !== 'escalate' && context?.workflowId) {
    await emit({
      topic: 'workflow.resumed',
      data: {
        workflowId: context.workflowId,
        resolution,
        context,
      },
    })
  }

  await emit({
    topic: 'error.resolved',
    data: resolution,
  })

  logger.info('Error resolved', { recovery, retryCount })
}

