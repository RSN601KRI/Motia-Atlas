/**
 * Error Detector Step
 * Detects and classifies errors from various sources
 */

import type { EventConfig, Handlers } from 'motia'

export const config: EventConfig = {
  name: 'ErrorDetector',
  type: 'event',
  subscribes: ['error.occurred', 'api.failure', 'data.validation-failed', 'approval.validation-failed'],
  emits: ['error.detected'],
  flows: ['error-recovery-flow'],
}

export const handler: Handlers['ErrorDetector'] = async (input, { emit, logger, state }) => {
  const { error, context, api, requestId } = input || {}
  
  logger.info('Detecting error', { error, context, requestId })

  const errorMessage = error instanceof Error ? error.message : String(error)
  
  // Classify error
  const errorClassification = {
    type: classifyErrorType(errorMessage),
    severity: classifySeverity(errorMessage, context),
    category: classifyCategory(context),
    recoverable: isRecoverable(errorMessage),
    timestamp: new Date().toISOString(),
    context: {
      ...context,
      api: api?.name || api?.url,
      requestId,
    },
  }

  // Store error
  const errors = state.get('detected-errors') || []
  errors.push({
    error: errorMessage,
    classification: errorClassification,
    originalInput: input,
  })
  state.set('detected-errors', errors)

  await emit({
    topic: 'error.detected',
    data: {
      error: errorMessage,
      classification: errorClassification,
      context,
    },
  })

  logger.info('Error detected and classified', {
    type: errorClassification.type,
    severity: errorClassification.severity,
    recoverable: errorClassification.recoverable,
  })
}

function classifyErrorType(errorMessage: string): string {
  if (errorMessage.includes('timeout') || errorMessage.includes('ETIMEDOUT')) return 'timeout'
  if (errorMessage.includes('network') || errorMessage.includes('ECONNREFUSED')) return 'network'
  if (errorMessage.includes('validation') || errorMessage.includes('invalid')) return 'validation'
  if (errorMessage.includes('permission') || errorMessage.includes('unauthorized')) return 'permission'
  if (errorMessage.includes('not found') || errorMessage.includes('404')) return 'not-found'
  if (errorMessage.includes('server error') || errorMessage.includes('500')) return 'server-error'
  return 'unknown'
}

function classifySeverity(errorMessage: string, context: any): string {
  if (errorMessage.includes('critical') || errorMessage.includes('fatal')) return 'critical'
  if (errorMessage.includes('permission') || errorMessage.includes('unauthorized')) return 'high'
  if (errorMessage.includes('timeout') || errorMessage.includes('network')) return 'medium'
  if (errorMessage.includes('validation')) return 'low'
  if (context?.priority === 'high' || context?.critical) return 'high'
  return 'medium'
}

function classifyCategory(context: any): string {
  if (context?.api) return 'api'
  if (context?.data) return 'data'
  if (context?.approval) return 'approval'
  if (context?.workflow) return 'workflow'
  return 'general'
}

function isRecoverable(errorMessage: string): boolean {
  const recoverableTypes = ['timeout', 'network', 'server-error']
  return recoverableTypes.some(type => errorMessage.toLowerCase().includes(type))
}

