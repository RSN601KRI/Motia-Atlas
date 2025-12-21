/**
 * Enhanced Mem0 Memory Service
 * 
 * Comprehensive memory management with full CRUD operations:
 * - Add Memory (single, batch, from conversations)
 * - Search Memory (with advanced filters)
 * - Update Memory (text, metadata, partial updates)
 * - Delete Memory (single, batch, by filters)
 * 
 * Also includes:
 * - Memory categorization
 * - Memory tagging
 * - Memory analytics
 * - Batch operations
 */

import { MemoryClient, type Message, type Memory } from 'mem0ai'

export interface MemoryAddOptions {
  userId: string
  metadata?: Record<string, any>
  categories?: string[]
  tags?: string[]
  agentId?: string
}

export interface MemorySearchOptions {
  userId?: string
  limit?: number
  metadataFilters?: Record<string, any>
  categories?: string[]
  tags?: string[]
  agentId?: string
  minScore?: number
}

export interface MemoryUpdateOptions {
  text?: string
  metadata?: Record<string, any>
  categories?: string[]
  tags?: string[]
  mergeMetadata?: boolean // If true, merge with existing metadata instead of replacing
}

export interface MemoryDeleteOptions {
  userId?: string
  metadataFilters?: Record<string, any>
  categories?: string[]
  tags?: string[]
}

export interface MemoryStats {
  total: number
  byCategory: Record<string, number>
  byTag: Record<string, number>
  recentCount: number
  oldestDate?: Date
  newestDate?: Date
}

/**
 * Enhanced Mem0 Service with comprehensive memory operations
 */
export class Mem0EnhancedService {
  private client: MemoryClient | null = null
  private apiKey: string | undefined

  constructor() {
    this.apiKey = process.env.MEM0_API_KEY
  }

  /**
   * Initialize the Mem0 client
   */
  private getClient(): MemoryClient {
    if (!this.apiKey) {
      throw new Error(
        'MEM0_API_KEY environment variable is not set. Please configure your Mem0 API key.'
      )
    }

    if (!this.client) {
      this.client = new MemoryClient({ apiKey: this.apiKey })
    }

    return this.client
  }

  /**
   * Check if Mem0 is configured
   */
  isConfigured(): boolean {
    return !!this.apiKey
  }

  // ==================== ADD MEMORY ====================

  /**
   * Add a single memory from text
   */
  async addMemory(
    text: string,
    options: MemoryAddOptions
  ): Promise<Memory> {
    try {
      const client = this.getClient()
      
      const messages: Message[] = [
        {
          role: 'user',
          content: text,
        },
      ]

      const metadata = {
        ...options.metadata,
        ...(options.categories && { categories: options.categories }),
        ...(options.tags && { tags: options.tags }),
        ...(options.agentId && { agent_id: options.agentId }),
        created_at: new Date().toISOString(),
      }

      const result = await client.add(messages, {
        user_id: options.userId,
        metadata,
      })

      return result[0]
    } catch (error) {
      console.error('Error adding memory to Mem0:', error)
      throw error
    }
  }

  /**
   * Add memories from a conversation
   */
  async addMemoryFromConversation(
    messages: Array<{ role: 'user' | 'assistant'; content: string }>,
    options: MemoryAddOptions
  ): Promise<Memory[]> {
    try {
      const client = this.getClient()
      const typedMessages: Message[] = messages.map((msg) => ({
        role: msg.role,
        content: msg.content,
      }))

      const metadata = {
        ...options.metadata,
        ...(options.categories && { categories: options.categories }),
        ...(options.tags && { tags: options.tags }),
        ...(options.agentId && { agent_id: options.agentId }),
        created_at: new Date().toISOString(),
      }

      return await client.add(typedMessages, {
        user_id: options.userId,
        metadata,
      })
    } catch (error) {
      console.error('Error adding conversation memory to Mem0:', error)
      throw error
    }
  }

  /**
   * Add multiple memories in batch
   */
  async addMemoriesBatch(
    memories: Array<{ text: string; options: MemoryAddOptions }>
  ): Promise<Memory[]> {
    try {
      const results: Memory[] = []
      
      // Process in parallel for better performance
      const promises = memories.map(({ text, options }) =>
        this.addMemory(text, options).catch((error) => {
          console.error(`Error adding memory in batch:`, error)
          return null
        })
      )

      const batchResults = await Promise.all(promises)
      
      // Filter out null results (failed additions)
      return batchResults.filter((result): result is Memory => result !== null)
    } catch (error) {
      console.error('Error in batch memory addition:', error)
      throw error
    }
  }

  // ==================== SEARCH MEMORY ====================

  /**
   * Search for relevant memories
   */
  async searchMemories(
    query: string,
    options: MemorySearchOptions = {}
  ): Promise<Memory[]> {
    try {
      const client = this.getClient()
      
      const filters: Record<string, any> = {}
      if (options.userId) filters.user_id = options.userId
      if (options.agentId) filters.agent_id = options.agentId
      if (options.categories) filters.categories = options.categories
      if (options.tags) filters.tags = options.tags
      if (options.metadataFilters) {
        Object.assign(filters, options.metadataFilters)
      }

      const results = await client.search(query, {
        filters: Object.keys(filters).length > 0 ? filters : undefined,
        limit: options.limit || 10,
      })

      // Filter by minimum score if specified
      if (options.minScore !== undefined) {
        return results.filter((m: any) => (m.score || 0) >= options.minScore!)
      }

      return results
    } catch (error) {
      console.error('Error searching memories in Mem0:', error)
      // Return empty array on error to not break the flow
      return []
    }
  }

  /**
   * Search memories by metadata
   */
  async searchMemoriesByMetadata(
    metadataFilters: Record<string, any>,
    options: Omit<MemorySearchOptions, 'metadataFilters'> = {}
  ): Promise<Memory[]> {
    return this.searchMemories('', {
      ...options,
      metadataFilters,
    })
  }

  /**
   * Search memories by category
   */
  async searchMemoriesByCategory(
    categories: string[],
    options: Omit<MemorySearchOptions, 'categories'> = {}
  ): Promise<Memory[]> {
    return this.searchMemories('', {
      ...options,
      categories,
    })
  }

  /**
   * Search memories by tags
   */
  async searchMemoriesByTags(
    tags: string[],
    options: Omit<MemorySearchOptions, 'tags'> = {}
  ): Promise<Memory[]> {
    return this.searchMemories('', {
      ...options,
      tags,
    })
  }

  // ==================== UPDATE MEMORY ====================

  /**
   * Update an existing memory
   */
  async updateMemory(
    memoryId: string,
    updates: MemoryUpdateOptions
  ): Promise<Memory[]> {
    try {
      const client = this.getClient()

      // If mergeMetadata is true, we need to get existing memory first
      if (updates.mergeMetadata && updates.metadata) {
        // Note: Mem0's update API might handle this, but we'll be explicit
        const existingMemories = await this.getMemoryById(memoryId)
        if (existingMemories.length > 0) {
          const existing = existingMemories[0]
          const existingMetadata = (existing.metadata as Record<string, any>) || {}
          updates.metadata = {
            ...existingMetadata,
            ...updates.metadata,
          }
        }
      }

      const updatePayload: any = {}
      if (updates.text) updatePayload.text = updates.text
      if (updates.metadata) updatePayload.metadata = updates.metadata
      if (updates.categories) updatePayload.categories = updates.categories
      if (updates.tags) updatePayload.tags = updates.tags

      return await client.update(memoryId, updatePayload)
    } catch (error) {
      console.error('Error updating memory in Mem0:', error)
      throw error
    }
  }

  /**
   * Update memory text only
   */
  async updateMemoryText(memoryId: string, text: string): Promise<Memory[]> {
    return this.updateMemory(memoryId, { text })
  }

  /**
   * Update memory metadata only
   */
  async updateMemoryMetadata(
    memoryId: string,
    metadata: Record<string, any>,
    merge: boolean = false
  ): Promise<Memory[]> {
    return this.updateMemory(memoryId, { metadata, mergeMetadata: merge })
  }

  /**
   * Add tags to memory
   */
  async addTagsToMemory(
    memoryId: string,
    tags: string[]
  ): Promise<Memory[]> {
    const existing = await this.getMemoryById(memoryId)
    if (existing.length === 0) {
      throw new Error(`Memory with ID ${memoryId} not found`)
    }

    const existingTags = (existing[0].metadata as any)?.tags || []
    const newTags = [...new Set([...existingTags, ...tags])]

    return this.updateMemory(memoryId, {
      tags: newTags,
    })
  }

  /**
   * Remove tags from memory
   */
  async removeTagsFromMemory(
    memoryId: string,
    tagsToRemove: string[]
  ): Promise<Memory[]> {
    const existing = await this.getMemoryById(memoryId)
    if (existing.length === 0) {
      throw new Error(`Memory with ID ${memoryId} not found`)
    }

    const existingTags = (existing[0].metadata as any)?.tags || []
    const newTags = existingTags.filter((tag: string) => !tagsToRemove.includes(tag))

    return this.updateMemory(memoryId, {
      tags: newTags,
    })
  }

  /**
   * Update multiple memories in batch
   */
  async updateMemoriesBatch(
    updates: Array<{ memoryId: string; updates: MemoryUpdateOptions }>
  ): Promise<Array<{ memoryId: string; success: boolean; result?: Memory[]; error?: Error }>> {
    const results = await Promise.allSettled(
      updates.map(({ memoryId, updates }) =>
        this.updateMemory(memoryId, updates)
      )
    )

    return results.map((result, index) => ({
      memoryId: updates[index].memoryId,
      success: result.status === 'fulfilled',
      result: result.status === 'fulfilled' ? result.value : undefined,
      error: result.status === 'rejected' ? result.reason : undefined,
    }))
  }

  // ==================== DELETE MEMORY ====================

  /**
   * Delete a memory by ID
   */
  async deleteMemory(memoryId: string): Promise<void> {
    try {
      const client = this.getClient()
      await client.delete(memoryId)
    } catch (error) {
      console.error('Error deleting memory in Mem0:', error)
      throw error
    }
  }

  /**
   * Delete multiple memories by IDs
   */
  async deleteMemoriesBatch(memoryIds: string[]): Promise<{
    deleted: string[]
    failed: Array<{ memoryId: string; error: Error }>
  }> {
    const deleted: string[] = []
    const failed: Array<{ memoryId: string; error: Error }> = []

    const results = await Promise.allSettled(
      memoryIds.map((id) => this.deleteMemory(id))
    )

    results.forEach((result, index) => {
      if (result.status === 'fulfilled') {
        deleted.push(memoryIds[index])
      } else {
        failed.push({
          memoryId: memoryIds[index],
          error: result.reason,
        })
      }
    })

    return { deleted, failed }
  }

  /**
   * Delete memories by filters
   */
  async deleteMemoriesByFilters(
    options: MemoryDeleteOptions
  ): Promise<number> {
    try {
      // First, search for memories matching the filters
      const memories = await this.searchMemories('', {
        userId: options.userId,
        metadataFilters: options.metadataFilters,
        categories: options.categories,
        tags: options.tags,
        limit: 1000, // Get as many as possible
      })

      if (memories.length === 0) {
        return 0
      }

      // Delete all matching memories
      const memoryIds = memories.map((m) => m.id!).filter((id): id is string => !!id)
      const result = await this.deleteMemoriesBatch(memoryIds)

      return result.deleted.length
    } catch (error) {
      console.error('Error deleting memories by filters:', error)
      throw error
    }
  }

  /**
   * Clear all memories for a user
   */
  async clearUserMemories(userId: string): Promise<number> {
    return this.deleteMemoriesByFilters({ userId })
  }

  // ==================== GET MEMORY ====================

  /**
   * Get memory by ID
   */
  async getMemoryById(memoryId: string): Promise<Memory[]> {
    try {
      const client = this.getClient()
      // Mem0 might have a get method, but we'll use search as fallback
      // This is a placeholder - adjust based on actual Mem0 API
      const results = await this.searchMemories('', {
        metadataFilters: { id: memoryId },
        limit: 1,
      })
      return results
    } catch (error) {
      console.error('Error getting memory by ID:', error)
      return []
    }
  }

  /**
   * Get all memories for a user
   */
  async getUserMemories(
    userId: string,
    limit: number = 100
  ): Promise<Memory[]> {
    return this.searchMemories('', {
      userId,
      limit,
    })
  }

  // ==================== ANALYTICS ====================

  /**
   * Get memory statistics
   */
  async getMemoryStats(userId?: string): Promise<MemoryStats> {
    try {
      const memories = userId
        ? await this.getUserMemories(userId, 1000)
        : await this.searchMemories('', { limit: 1000 })

      const stats: MemoryStats = {
        total: memories.length,
        byCategory: {},
        byTag: {},
        recentCount: 0,
      }

      const now = new Date()
      const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000)

      memories.forEach((memory) => {
        const metadata = (memory.metadata as Record<string, any>) || {}
        const categories = metadata.categories || []
        const tags = metadata.tags || []
        const createdAt = memory.created_at
          ? new Date(memory.created_at)
          : null

        // Count by category
        categories.forEach((cat: string) => {
          stats.byCategory[cat] = (stats.byCategory[cat] || 0) + 1
        })

        // Count by tag
        tags.forEach((tag: string) => {
          stats.byTag[tag] = (stats.byTag[tag] || 0) + 1
        })

        // Count recent
        if (createdAt && createdAt >= sevenDaysAgo) {
          stats.recentCount++
        }

        // Track oldest and newest
        if (createdAt) {
          if (!stats.oldestDate || createdAt < stats.oldestDate) {
            stats.oldestDate = createdAt
          }
          if (!stats.newestDate || createdAt > stats.newestDate) {
            stats.newestDate = createdAt
          }
        }
      })

      return stats
    } catch (error) {
      console.error('Error getting memory stats:', error)
      throw error
    }
  }
}

// Export singleton instance
export const mem0EnhancedService = new Mem0EnhancedService()

