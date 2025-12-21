/**
 * Memory Manager
 * 
 * High-level memory management utilities that combine multiple operations
 * for common use cases like memory lifecycle management, memory cleanup,
 * and memory organization.
 */

import { mem0EnhancedService, type MemoryAddOptions, type MemoryUpdateOptions } from './mem0-enhanced.service'
import type { Memory } from 'mem0ai'

export interface MemoryLifecycleOptions {
  userId: string
  maxAge?: number // Days
  maxCount?: number
  categoriesToKeep?: string[]
  tagsToKeep?: string[]
}

/**
 * Memory Manager for high-level memory operations
 */
export class MemoryManager {
  /**
   * Add memory with automatic categorization
   */
  async addMemoryWithCategory(
    text: string,
    category: string,
    options: Omit<MemoryAddOptions, 'categories'>
  ): Promise<Memory> {
    return mem0EnhancedService.addMemory(text, {
      ...options,
      categories: [category],
    })
  }

  /**
   * Add memory with tags
   */
  async addMemoryWithTags(
    text: string,
    tags: string[],
    options: Omit<MemoryAddOptions, 'tags'>
  ): Promise<Memory> {
    return mem0EnhancedService.addMemory(text, {
      ...options,
      tags,
    })
  }

  /**
   * Update memory with new information (append or replace)
   */
  async updateMemoryWithNewInfo(
    memoryId: string,
    newText: string,
    append: boolean = false
  ): Promise<Memory[]> {
    if (append) {
      const existing = await mem0EnhancedService.getMemoryById(memoryId)
      if (existing.length > 0) {
        const existingText = existing[0].memory || ''
        return mem0EnhancedService.updateMemoryText(
          memoryId,
          `${existingText}\n${newText}`
        )
      }
    }
    return mem0EnhancedService.updateMemoryText(memoryId, newText)
  }

  /**
   * Archive old memories (move to archive category)
   */
  async archiveMemories(
    userId: string,
    olderThanDays: number = 30
  ): Promise<number> {
    const cutoffDate = new Date()
    cutoffDate.setDate(cutoffDate.getDate() - olderThanDays)

    const memories = await mem0EnhancedService.getUserMemories(userId, 1000)
    const oldMemories = memories.filter((m) => {
      if (!m.created_at) return false
      return new Date(m.created_at) < cutoffDate
    })

    let archived = 0
    for (const memory of oldMemories) {
      if (memory.id) {
        try {
          await mem0EnhancedService.addTagsToMemory(memory.id, ['archived'])
          archived++
        } catch (error) {
          console.error(`Error archiving memory ${memory.id}:`, error)
        }
      }
    }

    return archived
  }

  /**
   * Clean up old memories based on lifecycle rules
   */
  async cleanupMemories(options: MemoryLifecycleOptions): Promise<{
    deleted: number
    archived: number
    kept: number
  }> {
    const { userId, maxAge, maxCount, categoriesToKeep, tagsToKeep } = options

    const memories = await mem0EnhancedService.getUserMemories(userId, 1000)
    let deleted = 0
    let archived = 0
    let kept = 0

    // Sort by date (newest first)
    const sortedMemories = memories.sort((a, b) => {
      const dateA = a.created_at ? new Date(a.created_at).getTime() : 0
      const dateB = b.created_at ? new Date(b.created_at).getTime() : 0
      return dateB - dateA
    })

    for (const memory of sortedMemories) {
      if (!memory.id) continue

      const metadata = (memory.metadata as Record<string, any>) || {}
      const categories = metadata.categories || []
      const tags = metadata.tags || []
      const createdAt = memory.created_at ? new Date(memory.created_at) : null

      // Check if memory should be kept
      const shouldKeep =
        (categoriesToKeep && categories.some((c: string) => categoriesToKeep.includes(c))) ||
        (tagsToKeep && tags.some((t: string) => tagsToKeep.includes(t)))

      if (shouldKeep) {
        kept++
        continue
      }

      // Check age
      if (maxAge && createdAt) {
        const ageInDays = (Date.now() - createdAt.getTime()) / (1000 * 60 * 60 * 24)
        if (ageInDays > maxAge) {
          try {
            await mem0EnhancedService.deleteMemory(memory.id)
            deleted++
            continue
          } catch (error) {
            console.error(`Error deleting memory ${memory.id}:`, error)
          }
        }
      }

      // Check count limit
      if (maxCount && kept + archived >= maxCount) {
        try {
          await mem0EnhancedService.deleteMemory(memory.id)
          deleted++
        } catch (error) {
          console.error(`Error deleting memory ${memory.id}:`, error)
        }
      } else {
        kept++
      }
    }

    return { deleted, archived, kept }
  }

  /**
   * Merge duplicate memories
   */
  async mergeDuplicateMemories(
    userId: string,
    similarityThreshold: number = 0.9
  ): Promise<number> {
    const memories = await mem0EnhancedService.getUserMemories(userId, 1000)
    const merged: string[] = []
    let mergeCount = 0

    for (let i = 0; i < memories.length; i++) {
      if (merged.includes(memories[i].id!)) continue

      const memory1 = memories[i]
      const duplicates: string[] = []

      for (let j = i + 1; j < memories.length; j++) {
        if (merged.includes(memories[j].id!)) continue

        const memory2 = memories[j]
        // Simple similarity check (in production, use proper similarity algorithm)
        const similarity = this.calculateSimilarity(
          memory1.memory || '',
          memory2.memory || ''
        )

        if (similarity >= similarityThreshold) {
          duplicates.push(memory2.id!)
        }
      }

      if (duplicates.length > 0) {
        // Merge duplicates into the first memory
        const allTexts = [
          memory1.memory || '',
          ...duplicates.map((id) => {
            const mem = memories.find((m) => m.id === id)
            return mem?.memory || ''
          }),
        ].filter((t) => t.length > 0)

        const mergedText = allTexts.join('\n\n')

        await mem0EnhancedService.updateMemoryText(memory1.id!, mergedText)

        // Delete duplicates
        for (const dupId of duplicates) {
          await mem0EnhancedService.deleteMemory(dupId)
          merged.push(dupId)
        }

        mergeCount += duplicates.length
      }

      merged.push(memory1.id!)
    }

    return mergeCount
  }

  /**
   * Simple similarity calculation (Jaccard similarity)
   * In production, use a proper NLP similarity algorithm
   */
  private calculateSimilarity(text1: string, text2: string): number {
    const words1 = new Set(text1.toLowerCase().split(/\s+/))
    const words2 = new Set(text2.toLowerCase().split(/\s+/))

    const intersection = new Set([...words1].filter((x) => words2.has(x)))
    const union = new Set([...words1, ...words2])

    return intersection.size / union.size
  }

  /**
   * Organize memories by adding categories based on content
   */
  async organizeMemoriesByContent(
    userId: string,
    categoryRules: Array<{ keywords: string[]; category: string }>
  ): Promise<number> {
    const memories = await mem0EnhancedService.getUserMemories(userId, 1000)
    let organized = 0

    for (const memory of memories) {
      if (!memory.id || !memory.memory) continue

      const text = memory.memory.toLowerCase()
      const metadata = (memory.metadata as Record<string, any>) || {}
      const existingCategories = metadata.categories || []

      // Find matching category
      for (const rule of categoryRules) {
        const matches = rule.keywords.some((keyword) =>
          text.includes(keyword.toLowerCase())
        )

        if (matches && !existingCategories.includes(rule.category)) {
          await mem0EnhancedService.addTagsToMemory(memory.id, [rule.category])
          organized++
          break
        }
      }
    }

    return organized
  }
}

// Export singleton instance
export const memoryManager = new MemoryManager()

