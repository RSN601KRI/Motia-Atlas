/**
 * Enhanced Memory Middleware
 * 
 * Uses the enhanced Mem0 service with full CRUD capabilities
 * Provides automatic memory orchestration with advanced features
 */

import type { ApiMiddleware } from 'motia'
import { mem0EnhancedService } from '../src/services/memory'

/**
 * Enhanced memory middleware with full CRUD support
 */
export const enhancedMemoryMiddleware: ApiMiddleware = async (req, ctx, next) => {
  const { logger } = ctx

  // Skip if Mem0 is not configured
  if (!mem0EnhancedService.isConfigured()) {
    logger.warn('Mem0 is not configured. Skipping memory layer orchestration.')
    return await next()
  }

  // Extract user ID from request
  const userId =
    req.headers?.['x-user-id'] ||
    req.headers?.['user-id'] ||
    req.body?.user_id ||
    req.body?.userId ||
    req.query?.user_id ||
    req.query?.userId ||
    'anonymous'

  // Extract request information
  const requestMethod = req.method || 'GET'
  const requestPath = req.path || req.url || '/'
  const requestBody = req.body
  const requestQuery = req.query

  // Build search query
  const searchQuery = buildSearchQuery({
    method: requestMethod,
    path: requestPath,
    body: requestBody,
    query: requestQuery,
  })

  // Before handler: Search for relevant memories
  let relevantMemories: any[] = []

  try {
    relevantMemories = await mem0EnhancedService.searchMemories(searchQuery, {
      userId: userId as string,
      limit: 5,
      metadataFilters: {
        path: requestPath,
        method: requestMethod,
      },
    })

    if (relevantMemories.length > 0) {
      logger.info('Found relevant memories', {
        userId,
        count: relevantMemories.length,
        memories: relevantMemories.map((m) => ({
          id: m.id,
          memory: m.memory || m.data?.memory,
          score: m.score,
        })),
      })

      // Attach memories to context
      ctx.memory = {
        relevant: relevantMemories,
        userId: userId as string,
      }
    } else {
      logger.debug('No relevant memories found', { userId, query: searchQuery })
      ctx.memory = {
        relevant: [],
        userId: userId as string,
      }
    }
  } catch (error) {
    logger.error('Error searching memories', {
      error,
      userId,
      query: searchQuery,
    })
    ctx.memory = {
      relevant: [],
      userId: userId as string,
      error: 'Memory search failed',
    }
  }

  // Execute the handler
  const response = await next()

  // After handler: Store conversation as memory
  try {
    const messages = buildMessagesFromRequestResponse(
      req,
      response,
      requestMethod,
      requestPath
    )

    if (messages.length > 0) {
      // Use enhanced service to add memory with metadata
      await mem0EnhancedService.addMemoryFromConversation(messages, {
        userId: userId as string,
        metadata: {
          method: requestMethod,
          path: requestPath,
          timestamp: new Date().toISOString(),
          responseStatus: response?.status || 200,
        },
        categories: ['api', 'conversation'],
        tags: [requestMethod.toLowerCase(), requestPath.replace(/\//g, '-')],
      })

      logger.info('Stored conversation in memory', {
        userId,
        messageCount: messages.length,
        path: requestPath,
      })
    }
  } catch (error) {
    logger.error('Error storing memory', {
      error,
      userId,
      path: requestPath,
    })
    // Don't fail the request if memory storage fails
  }

  return response
}

/**
 * Build search query from request context
 */
function buildSearchQuery(context: {
  method: string
  path: string
  body?: any
  query?: any
}): string {
  const parts: string[] = []

  parts.push(`${context.method} ${context.path}`)

  if (context.body && typeof context.body === 'object') {
    const bodyText = extractTextFromBody(context.body)
    if (bodyText) {
      parts.push(bodyText)
    }
  }

  if (context.query && typeof context.query === 'object') {
    const queryText = Object.entries(context.query)
      .map(([key, value]) => `${key}: ${value}`)
      .join(', ')
    if (queryText) {
      parts.push(queryText)
    }
  }

  return parts.join(' ')
}

/**
 * Extract text from body, avoiding sensitive fields
 */
function extractTextFromBody(body: any): string {
  const sensitiveFields = ['password', 'token', 'secret', 'apiKey', 'api_key']
  const parts: string[] = []

  if (typeof body === 'string') {
    return body
  }

  if (typeof body === 'object' && body !== null) {
    for (const [key, value] of Object.entries(body)) {
      if (sensitiveFields.some((field) => key.toLowerCase().includes(field))) {
        continue
      }

      if (typeof value === 'string' && value.length > 0) {
        parts.push(value)
      } else if (typeof value === 'object' && value !== null) {
        const nested = extractTextFromBody(value)
        if (nested) {
          parts.push(nested)
        }
      }
    }
  }

  return parts.join(' ')
}

/**
 * Build messages from request and response
 */
function buildMessagesFromRequestResponse(
  req: any,
  response: any,
  method: string,
  path: string
): Array<{ role: 'user' | 'assistant'; content: string }> {
  const messages: Array<{ role: 'user' | 'assistant'; content: string }> = []

  // User message (request)
  const userContent = buildUserMessageContent(req, method, path)
  if (userContent) {
    messages.push({
      role: 'user',
      content: userContent,
    })
  }

  // Assistant message (response)
  const assistantContent = buildAssistantMessageContent(response)
  if (assistantContent) {
    messages.push({
      role: 'assistant',
      content: assistantContent,
    })
  }

  return messages
}

/**
 * Build user message content
 */
function buildUserMessageContent(req: any, method: string, path: string): string {
  const parts: string[] = []
  parts.push(`${method} ${path}`)

  if (req.body && typeof req.body === 'object') {
    const bodyText = extractTextFromBody(req.body)
    if (bodyText) {
      parts.push(`Request: ${bodyText}`)
    }
  }

  if (req.query && typeof req.query === 'object') {
    const queryText = Object.entries(req.query)
      .map(([key, value]) => `${key}=${value}`)
      .join('&')
    if (queryText) {
      parts.push(`Query: ${queryText}`)
    }
  }

  return parts.join('\n')
}

/**
 * Build assistant message content
 */
function buildAssistantMessageContent(response: any): string {
  if (!response) {
    return ''
  }

  const parts: string[] = []
  parts.push(`Status: ${response.status || 200}`)

  if (response.body) {
    if (typeof response.body === 'string') {
      parts.push(`Response: ${response.body}`)
    } else if (typeof response.body === 'object') {
      const bodyText = extractTextFromBody(response.body)
      if (bodyText) {
        parts.push(`Response: ${bodyText}`)
      } else {
        parts.push(`Response: ${JSON.stringify(response.body)}`)
      }
    }
  }

  return parts.join('\n')
}

