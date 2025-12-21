/**
 * Memory CRUD Operations Demo Step
 * 
 * Demonstrates all memory operations:
 * - Add Memory
 * - Search Memory
 * - Update Memory
 * - Delete Memory
 */

import type { ApiRouteConfig, Handlers } from 'motia'
import { z } from 'zod'
import { mem0EnhancedService } from '../services/memory/mem0-enhanced.service'
import { memoryManager } from '../services/memory/memory-manager'

export const config: ApiRouteConfig = {
  name: 'MemoryCRUD',
  type: 'api',
  path: '/memory',
  method: 'POST',
  description: 'Memory CRUD operations endpoint',
  flows: ['memory-flow'],
  responseSchema: {
    200: z.object({
      success: z.boolean(),
      operation: z.string(),
      result: z.any(),
    }),
    400: z.object({
      error: z.string(),
    }),
  },
}

export const handler: Handlers['MemoryCRUD'] = async (req, { logger, state }) => {
  const { operation, userId = 'demo-user', ...params } = req.body || {}

  logger.info('Memory CRUD operation requested', { operation, userId })

  try {
    switch (operation) {
      case 'add': {
        const { text, categories, tags, metadata } = params
        const memory = await mem0EnhancedService.addMemory(text, {
          userId,
          categories: categories || ['demo'],
          tags: tags || [],
          metadata: metadata || {},
        })
        return {
          status: 200,
          body: {
            success: true,
            operation: 'add',
            result: {
              id: memory.id,
              memory: memory.memory,
            },
          },
        }
      }

      case 'add-conversation': {
        const { messages, categories, tags, metadata } = params
        const memories = await mem0EnhancedService.addMemoryFromConversation(
          messages,
          {
            userId,
            categories: categories || ['conversation'],
            tags: tags || [],
            metadata: metadata || {},
          }
        )
        return {
          status: 200,
          body: {
            success: true,
            operation: 'add-conversation',
            result: {
              count: memories.length,
              memories: memories.map((m) => ({
                id: m.id,
                memory: m.memory,
              })),
            },
          },
        }
      }

      case 'add-batch': {
        const { memories } = params
        const results = await mem0EnhancedService.addMemoriesBatch(memories)
        return {
          status: 200,
          body: {
            success: true,
            operation: 'add-batch',
            result: {
              count: results.length,
              memories: results.map((m) => ({
                id: m.id,
                memory: m.memory,
              })),
            },
          },
        }
      }

      case 'search': {
        const { query, limit = 5, minScore, categories, tags } = params
        const memories = await mem0EnhancedService.searchMemories(query || '', {
          userId,
          limit,
          minScore,
          categories,
          tags,
        })
        return {
          status: 200,
          body: {
            success: true,
            operation: 'search',
            result: {
              count: memories.length,
              memories: memories.map((m) => ({
                id: m.id,
                memory: m.memory || m.data?.memory,
                score: m.score,
                metadata: m.metadata,
              })),
            },
          },
        }
      }

      case 'search-by-category': {
        const { categories, limit = 10 } = params
        const memories = await mem0EnhancedService.searchMemoriesByCategory(
          categories,
          { userId, limit }
        )
        return {
          status: 200,
          body: {
            success: true,
            operation: 'search-by-category',
            result: {
              count: memories.length,
              memories: memories.map((m) => ({
                id: m.id,
                memory: m.memory || m.data?.memory,
              })),
            },
          },
        }
      }

      case 'search-by-tags': {
        const { tags, limit = 10 } = params
        const memories = await mem0EnhancedService.searchMemoriesByTags(tags, {
          userId,
          limit,
        })
        return {
          status: 200,
          body: {
            success: true,
            operation: 'search-by-tags',
            result: {
              count: memories.length,
              memories: memories.map((m) => ({
                id: m.id,
                memory: m.memory || m.data?.memory,
              })),
            },
          },
        }
      }

      case 'update': {
        const { memoryId, text, metadata, tags, mergeMetadata } = params
        const updated = await mem0EnhancedService.updateMemory(memoryId, {
          text,
          metadata,
          tags,
          mergeMetadata,
        })
        return {
          status: 200,
          body: {
            success: true,
            operation: 'update',
            result: {
              updated: updated.map((m) => ({
                id: m.id,
                memory: m.memory,
              })),
            },
          },
        }
      }

      case 'add-tags': {
        const { memoryId, tags } = params
        const updated = await mem0EnhancedService.addTagsToMemory(memoryId, tags)
        return {
          status: 200,
          body: {
            success: true,
            operation: 'add-tags',
            result: {
              updated: updated.map((m) => ({
                id: m.id,
                tags: (m.metadata as any)?.tags || [],
              })),
            },
          },
        }
      }

      case 'delete': {
        const { memoryId } = params
        await mem0EnhancedService.deleteMemory(memoryId)
        return {
          status: 200,
          body: {
            success: true,
            operation: 'delete',
            result: { deleted: memoryId },
          },
        }
      }

      case 'delete-batch': {
        const { memoryIds } = params
        const result = await mem0EnhancedService.deleteMemoriesBatch(memoryIds)
        return {
          status: 200,
          body: {
            success: true,
            operation: 'delete-batch',
            result: {
              deleted: result.deleted,
              failed: result.failed,
            },
          },
        }
      }

      case 'delete-by-filters': {
        const { categories, tags, metadataFilters } = params
        const deletedCount = await mem0EnhancedService.deleteMemoriesByFilters({
          userId,
          categories,
          tags,
          metadataFilters,
        })
        return {
          status: 200,
          body: {
            success: true,
            operation: 'delete-by-filters',
            result: { deletedCount },
          },
        }
      }

      case 'stats': {
        const stats = await mem0EnhancedService.getMemoryStats(userId)
        return {
          status: 200,
          body: {
            success: true,
            operation: 'stats',
            result: stats,
          },
        }
      }

      case 'cleanup': {
        const { maxAge, maxCount, categoriesToKeep, tagsToKeep } = params
        const result = await memoryManager.cleanupMemories({
          userId,
          maxAge,
          maxCount,
          categoriesToKeep,
          tagsToKeep,
        })
        return {
          status: 200,
          body: {
            success: true,
            operation: 'cleanup',
            result,
          },
        }
      }

      case 'archive': {
        const { olderThanDays = 30 } = params
        const archived = await memoryManager.archiveMemories(userId, olderThanDays)
        return {
          status: 200,
          body: {
            success: true,
            operation: 'archive',
            result: { archived },
          },
        }
      }

      default:
        return {
          status: 400,
          body: {
            error: `Unknown operation: ${operation}. Supported: add, add-conversation, add-batch, search, search-by-category, search-by-tags, update, add-tags, delete, delete-batch, delete-by-filters, stats, cleanup, archive`,
          },
        }
    }
  } catch (error) {
    logger.error('Memory operation failed', { error, operation })
    return {
      status: 500,
      body: {
        error: error instanceof Error ? error.message : 'Unknown error',
        operation,
      },
    }
  }
}

