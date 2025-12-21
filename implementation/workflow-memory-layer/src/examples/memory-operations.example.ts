/**
 * Comprehensive Memory Operations Examples
 * 
 * Demonstrates all Mem0 capabilities:
 * - Add Memory (single, batch, from conversations)
 * - Search Memory (with filters, categories, tags)
 * - Update Memory (text, metadata, tags)
 * - Delete Memory (single, batch, by filters)
 * 
 * Also shows:
 * - Memory lifecycle management
 * - Memory organization
 * - Memory analytics
 */

import {
  mem0EnhancedService,
  memoryManager,
  type MemoryAddOptions,
  type MemorySearchOptions,
} from '../services/memory'

// ==================== ADD MEMORY EXAMPLES ====================

/**
 * Example 1: Add a single memory
 */
async function addSingleMemory() {
  const memory = await mem0EnhancedService.addMemory(
    'User prefers vegetarian food and is allergic to nuts',
    {
      userId: 'user-123',
      metadata: {
        source: 'profile',
        importance: 'high',
      },
      categories: ['preferences', 'dietary'],
      tags: ['vegetarian', 'allergies'],
    }
  )

  console.log('Added memory:', memory.id)
  return memory
}

/**
 * Example 2: Add memory from conversation
 */
async function addConversationMemory() {
  const messages = [
    {
      role: 'user' as const,
      content: 'I need help with my order',
    },
    {
      role: 'assistant' as const,
      content: 'I can help you with that. What is your order number?',
    },
    {
      role: 'user' as const,
      content: 'ORD-12345',
    },
    {
      role: 'assistant' as const,
      content: 'I found your order. It will be delivered tomorrow.',
    },
  ]

  const memories = await mem0EnhancedService.addMemoryFromConversation(
    messages,
    {
      userId: 'user-123',
      metadata: {
        conversationType: 'support',
        orderId: 'ORD-12345',
      },
      categories: ['conversation', 'support'],
      tags: ['order-inquiry'],
    }
  )

  console.log(`Added ${memories.length} memories from conversation`)
  return memories
}

/**
 * Example 3: Add multiple memories in batch
 */
async function addBatchMemories() {
  const memories = [
    {
      text: 'User likes dark mode interface',
      options: {
        userId: 'user-123',
        categories: ['preferences', 'ui'],
        tags: ['dark-mode'],
      },
    },
    {
      text: 'User prefers email notifications',
      options: {
        userId: 'user-123',
        categories: ['preferences', 'notifications'],
        tags: ['email'],
      },
    },
    {
      text: 'User has premium subscription',
      options: {
        userId: 'user-123',
        categories: ['account', 'subscription'],
        tags: ['premium'],
      },
    },
  ]

  const results = await mem0EnhancedService.addMemoriesBatch(memories)
  console.log(`Successfully added ${results.length} memories in batch`)
  return results
}

// ==================== SEARCH MEMORY EXAMPLES ====================

/**
 * Example 4: Search memories with query
 */
async function searchMemories() {
  const memories = await mem0EnhancedService.searchMemories(
    'dietary preferences and allergies',
    {
      userId: 'user-123',
      limit: 5,
      minScore: 0.7,
    }
  )

  console.log(`Found ${memories.length} relevant memories`)
  memories.forEach((m) => {
    console.log(`- ${m.memory} (score: ${m.score})`)
  })
  return memories
}

/**
 * Example 5: Search by category
 */
async function searchByCategory() {
  const memories = await mem0EnhancedService.searchMemoriesByCategory(
    ['preferences', 'dietary'],
    {
      userId: 'user-123',
      limit: 10,
    }
  )

  console.log(`Found ${memories.length} memories in categories`)
  return memories
}

/**
 * Example 6: Search by tags
 */
async function searchByTags() {
  const memories = await mem0EnhancedService.searchMemoriesByTags(
    ['vegetarian', 'allergies'],
    {
      userId: 'user-123',
    }
  )

  console.log(`Found ${memories.length} memories with tags`)
  return memories
}

/**
 * Example 7: Search by metadata
 */
async function searchByMetadata() {
  const memories = await mem0EnhancedService.searchMemoriesByMetadata(
    {
      source: 'profile',
      importance: 'high',
    },
    {
      userId: 'user-123',
    }
  )

  console.log(`Found ${memories.length} memories matching metadata`)
  return memories
}

// ==================== UPDATE MEMORY EXAMPLES ====================

/**
 * Example 8: Update memory text
 */
async function updateMemoryText() {
  const memoryId = 'memory-id-here'
  
  const updated = await mem0EnhancedService.updateMemoryText(
    memoryId,
    'User prefers vegetarian food, is allergic to nuts, and prefers organic produce'
  )

  console.log('Updated memory text')
  return updated
}

/**
 * Example 9: Update memory metadata
 */
async function updateMemoryMetadata() {
  const memoryId = 'memory-id-here'
  
  const updated = await mem0EnhancedService.updateMemoryMetadata(
    memoryId,
    {
      lastUpdated: new Date().toISOString(),
      verified: true,
      source: 'user-profile-update',
    },
    true // Merge with existing metadata
  )

  console.log('Updated memory metadata')
  return updated
}

/**
 * Example 10: Add tags to memory
 */
async function addTagsToMemory() {
  const memoryId = 'memory-id-here'
  
  const updated = await mem0EnhancedService.addTagsToMemory(memoryId, [
    'verified',
    'important',
  ])

  console.log('Added tags to memory')
  return updated
}

/**
 * Example 11: Remove tags from memory
 */
async function removeTagsFromMemory() {
  const memoryId = 'memory-id-here'
  
  const updated = await mem0EnhancedService.removeTagsFromMemory(memoryId, [
    'temporary',
  ])

  console.log('Removed tags from memory')
  return updated
}

/**
 * Example 12: Update multiple memories in batch
 */
async function updateBatchMemories() {
  const updates = [
    {
      memoryId: 'memory-1',
      updates: {
        metadata: { verified: true },
      },
    },
    {
      memoryId: 'memory-2',
      updates: {
        text: 'Updated text',
        tags: ['updated'],
      },
    },
  ]

  const results = await mem0EnhancedService.updateMemoriesBatch(updates)
  
  const successful = results.filter((r) => r.success).length
  console.log(`Successfully updated ${successful} out of ${results.length} memories`)
  
  return results
}

// ==================== DELETE MEMORY EXAMPLES ====================

/**
 * Example 13: Delete single memory
 */
async function deleteSingleMemory() {
  const memoryId = 'memory-id-here'
  
  await mem0EnhancedService.deleteMemory(memoryId)
  console.log('Deleted memory')
}

/**
 * Example 14: Delete multiple memories
 */
async function deleteBatchMemories() {
  const memoryIds = ['memory-1', 'memory-2', 'memory-3']
  
  const result = await mem0EnhancedService.deleteMemoriesBatch(memoryIds)
  
  console.log(`Deleted ${result.deleted.length} memories`)
  if (result.failed.length > 0) {
    console.log(`Failed to delete ${result.failed.length} memories`)
  }
  
  return result
}

/**
 * Example 15: Delete memories by filters
 */
async function deleteMemoriesByFilters() {
  const deletedCount = await mem0EnhancedService.deleteMemoriesByFilters({
    userId: 'user-123',
    categories: ['temporary'],
    tags: ['old'],
  })

  console.log(`Deleted ${deletedCount} memories matching filters`)
  return deletedCount
}

/**
 * Example 16: Clear all user memories
 */
async function clearUserMemories() {
  const deletedCount = await mem0EnhancedService.clearUserMemories('user-123')
  console.log(`Cleared ${deletedCount} memories for user`)
  return deletedCount
}

// ==================== MEMORY MANAGEMENT EXAMPLES ====================

/**
 * Example 17: Archive old memories
 */
async function archiveOldMemories() {
  const archived = await memoryManager.archiveMemories('user-123', 30)
  console.log(`Archived ${archived} old memories`)
  return archived
}

/**
 * Example 18: Cleanup memories based on lifecycle rules
 */
async function cleanupMemories() {
  const result = await memoryManager.cleanupMemories({
    userId: 'user-123',
    maxAge: 90, // Days
    maxCount: 1000,
    categoriesToKeep: ['important', 'preferences'],
    tagsToKeep: ['verified'],
  })

  console.log('Cleanup results:', result)
  return result
}

/**
 * Example 19: Merge duplicate memories
 */
async function mergeDuplicates() {
  const merged = await memoryManager.mergeDuplicateMemories('user-123', 0.9)
  console.log(`Merged ${merged} duplicate memories`)
  return merged
}

/**
 * Example 20: Organize memories by content
 */
async function organizeMemories() {
  const categoryRules = [
    {
      keywords: ['vegetarian', 'vegan', 'diet', 'food'],
      category: 'dietary-preferences',
    },
    {
      keywords: ['allergy', 'allergic', 'intolerance'],
      category: 'health',
    },
    {
      keywords: ['premium', 'subscription', 'plan'],
      category: 'account',
    },
  ]

  const organized = await memoryManager.organizeMemoriesByContent(
    'user-123',
    categoryRules
  )

  console.log(`Organized ${organized} memories`)
  return organized
}

// ==================== ANALYTICS EXAMPLES ====================

/**
 * Example 21: Get memory statistics
 */
async function getMemoryStats() {
  const stats = await mem0EnhancedService.getMemoryStats('user-123')
  
  console.log('Memory Statistics:')
  console.log(`Total: ${stats.total}`)
  console.log(`Recent (7 days): ${stats.recentCount}`)
  console.log('By Category:', stats.byCategory)
  console.log('By Tag:', stats.byTag)
  console.log(`Oldest: ${stats.oldestDate}`)
  console.log(`Newest: ${stats.newestDate}`)
  
  return stats
}

// ==================== COMPLETE WORKFLOW EXAMPLE ====================

/**
 * Example 22: Complete memory lifecycle workflow
 */
async function completeMemoryWorkflow() {
  const userId = 'user-123'

  // 1. Add initial memories
  console.log('Step 1: Adding memories...')
  await addSingleMemory()
  await addBatchMemories()

  // 2. Search and use memories
  console.log('Step 2: Searching memories...')
  const relevant = await searchMemories()

  // 3. Update memories based on new information
  console.log('Step 3: Updating memories...')
  if (relevant.length > 0 && relevant[0].id) {
    await updateMemoryText(relevant[0].id)
  }

  // 4. Organize memories
  console.log('Step 4: Organizing memories...')
  await organizeMemories()

  // 5. Get analytics
  console.log('Step 5: Getting statistics...')
  const stats = await getMemoryStats()

  // 6. Cleanup old memories
  console.log('Step 6: Cleaning up old memories...')
  await cleanupMemories()

  console.log('Memory workflow completed!')
  return stats
}

// Export all examples
export {
  addSingleMemory,
  addConversationMemory,
  addBatchMemories,
  searchMemories,
  searchByCategory,
  searchByTags,
  searchByMetadata,
  updateMemoryText,
  updateMemoryMetadata,
  addTagsToMemory,
  removeTagsFromMemory,
  updateBatchMemories,
  deleteSingleMemory,
  deleteBatchMemories,
  deleteMemoriesByFilters,
  clearUserMemories,
  archiveOldMemories,
  cleanupMemories,
  mergeDuplicates,
  organizeMemories,
  getMemoryStats,
  completeMemoryWorkflow,
}

