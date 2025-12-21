import { MemoryClient, type Message, type Memory } from 'mem0ai'

/**
 * Mem0 Memory Service
 * 
 * Provides a service layer for Mem0 memory operations including:
 * - Adding memories from conversations
 * - Searching for relevant memories
 * - Updating existing memories
 * - Deleting memories
 */
export class Mem0Service {
  private client: MemoryClient | null = null
  private apiKey: string | undefined

  constructor() {
    this.apiKey = process.env.MEM0_API_KEY
  }

  /**
   * Initialize the Mem0 client
   * @throws Error if API key is not configured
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
   * Add memories from a conversation
   * @param messages Array of conversation messages
   * @param userId User identifier for memory isolation
   * @param metadata Optional metadata to attach to memories
   */
  async addMemory(
    messages: Array<{ role: 'user' | 'assistant'; content: string }>,
    userId: string,
    metadata?: Record<string, any>
  ): Promise<Memory[]> {
    try {
      const client = this.getClient()
      const typedMessages: Message[] = messages.map((msg) => ({
        role: msg.role,
        content: msg.content,
      }))
      
      return await client.add(typedMessages, {
        user_id: userId,
        ...(metadata && { metadata }),
      })
    } catch (error) {
      console.error('Error adding memory to Mem0:', error)
      throw error
    }
  }

  /**
   * Search for relevant memories
   * @param query Search query
   * @param userId User identifier for memory isolation
   * @param limit Maximum number of results to return
   * @param metadataFilters Optional metadata filters
   */
  async searchMemories(
    query: string,
    userId: string,
    limit: number = 5,
    metadataFilters?: Record<string, any>
  ): Promise<Memory[]> {
    try {
      const client = this.getClient()
      const filters = {
        user_id: userId,
        ...metadataFilters,
      }

      return await client.search(query, {
        filters,
        limit,
      })
    } catch (error) {
      console.error('Error searching memories in Mem0:', error)
      // Return empty array on error to not break the flow
      return []
    }
  }

  /**
   * Update an existing memory
   * @param memoryId Memory ID to update
   * @param updates Updates to apply
   */
  async updateMemory(
    memoryId: string,
    updates: {
      text?: string
      metadata?: Record<string, any>
    }
  ): Promise<Memory[]> {
    try {
      const client = this.getClient()
      return await client.update(memoryId, {
        text: updates.text,
        metadata: updates.metadata,
      })
    } catch (error) {
      console.error('Error updating memory in Mem0:', error)
      throw error
    }
  }

  /**
   * Delete a memory
   * @param memoryId Memory ID to delete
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
   * Check if Mem0 is configured
   */
  isConfigured(): boolean {
    return !!this.apiKey
  }
}

// Export singleton instance
export const mem0Service = new Mem0Service()

