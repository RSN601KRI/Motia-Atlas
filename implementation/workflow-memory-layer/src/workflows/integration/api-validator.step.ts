/**
 * API Validator Step
 * Validates API configurations before execution
 */

import type { EventConfig, Handlers } from 'motia'

export const config: EventConfig = {
  name: 'APIValidator',
  type: 'event',
  subscribes: ['api.call'],
  emits: ['api.validated', 'api.validation-failed'],
  flows: ['integration-flow'],
}

export const handler: Handlers['APIValidator'] = async (input, { emit, logger, state }) => {
  const { api, index } = input || {}
  
  logger.info('Validating API call', { api: api?.name || api?.url, index })

  const errors: string[] = []
  const warnings: string[] = []

  // Validate API configuration
  if (!api) {
    errors.push('API configuration is missing')
  } else {
    if (!api.url && !api.name) {
      errors.push('API URL or name is required')
    }
    if (api.method && !['GET', 'POST', 'PUT', 'DELETE', 'PATCH'].includes(api.method)) {
      errors.push(`Invalid HTTP method: ${api.method}`)
    }
    if (api.timeout && (api.timeout < 0 || api.timeout > 300000)) {
      warnings.push('Timeout value is unusual (should be 0-300000ms)')
    }
  }

  if (errors.length > 0) {
    await emit({
      topic: 'api.validation-failed',
      data: {
        api,
        index,
        errors,
        timestamp: new Date().toISOString(),
      },
    })
    return
  }

  // Store validation result
  state.set(`api-validation-${index}`, {
    api,
    index,
    validated: true,
    warnings,
    validatedAt: new Date().toISOString(),
  })

  await emit({
    topic: 'api.validated',
    data: {
      api,
      index,
      warnings,
      ...input,
    },
  })

  logger.info('API validated', { api: api?.name || api?.url, warnings: warnings.length })
}

