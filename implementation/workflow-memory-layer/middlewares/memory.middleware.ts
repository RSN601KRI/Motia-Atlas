import type { ApiMiddleware } from 'motia'
import { mem0Service } from '../src/services/memory/mem0.service'

/**
 * Memory Layer Middleware
 * 
 * This middleware provides memory orchestration as an aspect:
 * - Before handler: Searches for relevant memories and enriches context
 * - After handler: Stores conversation as memories for future reference
 * 
 * Usage:
 * ```typescript
 * import { memoryMiddleware } from '../middlewares/memory.middleware'
 * 
 * export const config: ApiRouteConfig = {
 *   // ... other config
 *   middleware: [memoryMiddleware],
 * }
 * ```
 */
export const memoryMiddleware: ApiMiddleware = async (req, ctx, next) => {
  const { logger } = ctx

  // Skip if Mem0 is not configured
  if (!mem0Service.isConfigured()) {
    logger.warn('Mem0 is not configured. Skipping memory layer orchestration.')
    return await next()
  }

  // Extract user ID from request
  // Priority: headers > body > query params > default
  const userId =
    req.headers?.['x-user-id'] ||
    req.headers?.['user-id'] ||
    req.body?.user_id ||
    req.body?.userId ||
    req.query?.user_id ||
    req.query?.userId ||
    'anonymous'

  // Extract request information for memory context
  const requestMethod = req.method || 'GET'
  const requestPath = req.path || req.url || '/'
  const requestBody = req.body
  const requestQuery = req.query

  // Build search query from request context
  const searchQuery = buildSearchQuery({
    method: requestMethod,
    path: requestPath,
    body: requestBody,
    query: requestQuery,
  })

  // Before handler: Search for relevant memories
  let relevantMemories: Array<{
    id?: string
    memory?: string
    data?: { memory?: string } | null
    user_id?: string
    categories?: string[]
    created_at?: Date
    score?: number
    metadata?: Record<string, any>
  }> = []

  try {
    relevantMemories = await mem0Service.searchMemories(
      searchQuery,
      userId as string,
      5 // Limit to top 5 most relevant memories
    )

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

      // Attach memories to context for handler access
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
    // Continue execution even if memory search fails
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
    // Build messages array from request and response
    const messages = buildMessagesFromRequestResponse(
      req,
      response,
      requestMethod,
      requestPath
    )

    if (messages.length > 0) {
      // Store memory with metadata
      await mem0Service.addMemory(messages, userId as string, {
        method: requestMethod,
        path: requestPath,
        timestamp: new Date().toISOString(),
        responseStatus: response?.status || 200,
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
 * Build a search query from request context
 */
function buildSearchQuery(context: {
  method: string
  path: string
  body?: any
  query?: any
}): string {
  const parts: string[] = []

  // Add method and path
  parts.push(`${context.method} ${context.path}`)

  // Add relevant body fields (avoid sensitive data)
  if (context.body && typeof context.body === 'object') {
    const bodyText = extractTextFromBody(context.body)
    if (bodyText) {
      parts.push(bodyText)
    }
  }

  // Add query parameters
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
 * Extract text content from request body, avoiding sensitive fields
 */
function extractTextFromBody(body: any): string {
  const sensitiveFields = ['password', 'token', 'secret', 'apiKey', 'api_key']
  const parts: string[] = []

  if (typeof body === 'string') {
    return body
  }

  if (typeof body === 'object' && body !== null) {
    for (const [key, value] of Object.entries(body)) {
      // Skip sensitive fields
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
 * Build messages array from request and response for memory storage
 */
function buildMessagesFromRequestResponse(
  req: any,
  response: any,
  method: string,
  path: string
): Array<{ role: 'user' | 'assistant'; content: string }> {
  const messages: Array<{ role: 'user' | 'assistant'; content: string }> = []

  // Add user message (request)
  const userContent = buildUserMessageContent(req, method, path)
  if (userContent) {
    messages.push({
      role: 'user',
      content: userContent,
    })
  }

  // Add assistant message (response)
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
 * Build user message content from request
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
 * Build assistant message content from response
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
      // Extract meaningful text from response body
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

