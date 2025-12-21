import type { ApiRouteConfig, Handlers } from 'motia'
import { z } from 'zod'
import { memoryMiddleware } from '../../middlewares/memory.middleware'

/**
 * Example API Step with Memory Layer Orchestration
 * 
 * This demonstrates how to use the memory middleware to:
 * - Automatically search for relevant memories before handling the request
 * - Store conversation as memories after handling the request
 * 
 * The memory information is available in the context object:
 * - ctx.memory.relevant - Array of relevant memories found
 * - ctx.memory.userId - User ID extracted from the request
 */
export const config: ApiRouteConfig = {
  name: 'HelloAPIWithMemory',
  type: 'api',
  path: '/hello-memory',
  method: 'GET',
  description: 'Hello endpoint with memory layer orchestration',
  emits: ['process-greeting'],
  flows: ['hello-world-flow'],
  middleware: [memoryMiddleware], // Add memory middleware
  responseSchema: {
    200: z.object({
      message: z.string(),
      status: z.string(),
      appName: z.string(),
      relevantMemories: z.array(z.object({
        id: z.string().optional(),
        memory: z.string().optional(),
        score: z.number().optional(),
      })).optional(),
    })
  }
}

export const handler: Handlers['HelloAPIWithMemory'] = async (req, { emit, logger, memory }) => {
  const appName = process.env.APP_NAME || 'Motia App'
  const timestamp = new Date().toISOString()
  
  logger.info('Hello API endpoint called with memory layer (TypeScript)', { 
    appName, 
    timestamp,
    hasMemory: !!memory,
    memoryCount: memory?.relevant?.length || 0,
  })

  // Access relevant memories from context
  const relevantMemories = memory?.relevant || []
  
  // Use memories to personalize the response
  let personalizedMessage = 'Hello request received! Processing in Python...'
  if (relevantMemories.length > 0) {
    const topMemory = relevantMemories[0]
    const memoryText = topMemory.memory || topMemory.data?.memory
    if (memoryText) {
      personalizedMessage = `Hello! I remember: ${memoryText}. Processing your request...`
    }
  }

  // Emit event for background processing in Python
  await emit({
    topic: 'process-greeting',
    data: {
      timestamp,
      appName,
      greetingPrefix: process.env.GREETING_PREFIX || 'Hello',
      requestId: Math.random().toString(36).substring(7),
      userId: memory?.userId || 'anonymous',
    }
  })
  
  return {
    status: 200,
    body: {
      message: personalizedMessage,
      status: 'processing',
      appName,
      relevantMemories: relevantMemories.map((m) => ({
        id: m.id,
        memory: m.memory || m.data?.memory,
        score: m.score,
      })),
    }
  }
}

