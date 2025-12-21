# Comprehensive Memory Operations Guide

This guide demonstrates all Mem0 capabilities integrated into the workflow memory layer.

## Overview

The enhanced memory service provides full CRUD operations:
- ✅ **Add Memory** - Single, batch, from conversations
- ✅ **Search Memory** - With filters, categories, tags, metadata
- ✅ **Update Memory** - Text, metadata, tags, partial updates
- ✅ **Delete Memory** - Single, batch, by filters

Plus advanced features:
- Memory lifecycle management
- Memory organization
- Memory analytics
- Batch operations

## Service Architecture

```
mem0EnhancedService (Enhanced Service)
├── Add Memory
│   ├── addMemory() - Single memory
│   ├── addMemoryFromConversation() - From messages
│   └── addMemoriesBatch() - Batch addition
├── Search Memory
│   ├── searchMemories() - Full search with filters
│   ├── searchMemoriesByCategory() - By category
│   ├── searchMemoriesByTags() - By tags
│   └── searchMemoriesByMetadata() - By metadata
├── Update Memory
│   ├── updateMemory() - Full update
│   ├── updateMemoryText() - Text only
│   ├── updateMemoryMetadata() - Metadata only
│   ├── addTagsToMemory() - Add tags
│   ├── removeTagsFromMemory() - Remove tags
│   └── updateMemoriesBatch() - Batch update
├── Delete Memory
│   ├── deleteMemory() - Single
│   ├── deleteMemoriesBatch() - Batch
│   ├── deleteMemoriesByFilters() - By filters
│   └── clearUserMemories() - All user memories
└── Analytics
    └── getMemoryStats() - Statistics

memoryManager (High-Level Manager)
├── addMemoryWithCategory() - Auto-categorize
├── addMemoryWithTags() - Auto-tag
├── updateMemoryWithNewInfo() - Append/replace
├── archiveMemories() - Archive old
├── cleanupMemories() - Lifecycle cleanup
├── mergeDuplicateMemories() - Deduplicate
└── organizeMemoriesByContent() - Auto-organize
```

## Quick Start

### 1. Import Services

```typescript
import {
  mem0EnhancedService,
  memoryManager,
} from './services/memory'
```

### 2. Add Memory

```typescript
// Single memory
const memory = await mem0EnhancedService.addMemory(
  'User prefers vegetarian food',
  {
    userId: 'user-123',
    categories: ['preferences'],
    tags: ['vegetarian'],
    metadata: { source: 'profile' },
  }
)

// From conversation
const memories = await mem0EnhancedService.addMemoryFromConversation(
  [
    { role: 'user', content: 'Hello' },
    { role: 'assistant', content: 'Hi there!' },
  ],
  { userId: 'user-123' }
)

// Batch
const results = await mem0EnhancedService.addMemoriesBatch([
  {
    text: 'Memory 1',
    options: { userId: 'user-123' },
  },
  {
    text: 'Memory 2',
    options: { userId: 'user-123' },
  },
])
```

### 3. Search Memory

```typescript
// Full search
const memories = await mem0EnhancedService.searchMemories(
  'dietary preferences',
  {
    userId: 'user-123',
    limit: 10,
    minScore: 0.7,
  }
)

// By category
const categoryMemories = await mem0EnhancedService.searchMemoriesByCategory(
  ['preferences', 'dietary'],
  { userId: 'user-123' }
)

// By tags
const taggedMemories = await mem0EnhancedService.searchMemoriesByTags(
  ['vegetarian', 'important'],
  { userId: 'user-123' }
)

// By metadata
const metadataMemories = await mem0EnhancedService.searchMemoriesByMetadata(
  { source: 'profile', verified: true },
  { userId: 'user-123' }
)
```

### 4. Update Memory

```typescript
// Update text
await mem0EnhancedService.updateMemoryText(
  memoryId,
  'Updated memory text'
)

// Update metadata (merge)
await mem0EnhancedService.updateMemoryMetadata(
  memoryId,
  { verified: true, lastUpdated: new Date().toISOString() },
  true // Merge with existing
)

// Add tags
await mem0EnhancedService.addTagsToMemory(memoryId, ['verified', 'important'])

// Remove tags
await mem0EnhancedService.removeTagsFromMemory(memoryId, ['temporary'])

// Full update
await mem0EnhancedService.updateMemory(memoryId, {
  text: 'New text',
  metadata: { updated: true },
  tags: ['updated'],
})
```

### 5. Delete Memory

```typescript
// Single
await mem0EnhancedService.deleteMemory(memoryId)

// Batch
const result = await mem0EnhancedService.deleteMemoriesBatch([
  'memory-1',
  'memory-2',
])
console.log(`Deleted: ${result.deleted.length}, Failed: ${result.failed.length}`)

// By filters
const deletedCount = await mem0EnhancedService.deleteMemoriesByFilters({
  userId: 'user-123',
  categories: ['temporary'],
})

// Clear all user memories
await mem0EnhancedService.clearUserMemories('user-123')
```

## Advanced Usage

### Memory Lifecycle Management

```typescript
// Archive old memories
const archived = await memoryManager.archiveMemories('user-123', 30) // 30 days

// Cleanup based on rules
const result = await memoryManager.cleanupMemories({
  userId: 'user-123',
  maxAge: 90, // Days
  maxCount: 1000,
  categoriesToKeep: ['important'],
  tagsToKeep: ['verified'],
})
```

### Memory Organization

```typescript
// Auto-categorize
await memoryManager.addMemoryWithCategory(
  'User likes dark mode',
  'ui-preferences',
  { userId: 'user-123' }
)

// Auto-tag
await memoryManager.addMemoryWithTags(
  'User has premium subscription',
  ['premium', 'account'],
  { userId: 'user-123' }
)

// Organize by content
await memoryManager.organizeMemoriesByContent('user-123', [
  {
    keywords: ['vegetarian', 'vegan'],
    category: 'dietary',
  },
  {
    keywords: ['allergy', 'allergic'],
    category: 'health',
  },
])
```

### Memory Analytics

```typescript
// Get statistics
const stats = await mem0EnhancedService.getMemoryStats('user-123')
console.log(`Total: ${stats.total}`)
console.log(`By Category:`, stats.byCategory)
console.log(`By Tag:`, stats.byTag)
console.log(`Recent (7 days): ${stats.recentCount}`)
```

### Deduplication

```typescript
// Merge duplicates
const merged = await memoryManager.mergeDuplicateMemories(
  'user-123',
  0.9 // Similarity threshold
)
```

## Integration with Motia Steps

### In API Steps

```typescript
import type { ApiRouteConfig, Handlers } from 'motia'
import { mem0EnhancedService } from '../services/memory'

export const config: ApiRouteConfig = {
  name: 'MemoryAPI',
  type: 'api',
  path: '/memory',
  method: 'POST',
}

export const handler: Handlers['MemoryAPI'] = async (req, { logger, state }) => {
  const { operation, userId, text } = req.body

  switch (operation) {
    case 'add':
      const memory = await mem0EnhancedService.addMemory(text, { userId })
      return { status: 200, body: { memory } }

    case 'search':
      const memories = await mem0EnhancedService.searchMemories(text, { userId })
      return { status: 200, body: { memories } }

    case 'update':
      const { memoryId, updates } = req.body
      const updated = await mem0EnhancedService.updateMemory(memoryId, updates)
      return { status: 200, body: { updated } }

    case 'delete':
      const { memoryId: id } = req.body
      await mem0EnhancedService.deleteMemory(id)
      return { status: 200, body: { deleted: true } }

    default:
      return { status: 400, body: { error: 'Invalid operation' } }
  }
}
```

### In Event Steps

```typescript
import type { EventConfig, Handlers } from 'motia'
import { mem0EnhancedService } from '../services/memory'

export const config: EventConfig = {
  name: 'ProcessMemory',
  type: 'event',
  subscribes: ['memory.process'],
}

export const handler: Handlers['ProcessMemory'] = async (input, { logger }) => {
  const { userId, memories } = input

  // Process and update memories
  for (const memory of memories) {
    await mem0EnhancedService.updateMemory(memory.id, {
      metadata: { processed: true },
    })
  }
}
```

## Best Practices

1. **Use Categories for Organization**: Group related memories
2. **Use Tags for Filtering**: Add multiple tags for flexible search
3. **Store Metadata**: Include source, timestamp, importance
4. **Regular Cleanup**: Archive or delete old memories
5. **Batch Operations**: Use batch methods for multiple operations
6. **Error Handling**: Always handle errors gracefully
7. **User Isolation**: Always specify userId for multi-tenant scenarios

## Examples

See `src/examples/memory-operations.example.ts` for comprehensive examples of all operations.

## API Reference

### Mem0EnhancedService

All methods return Promises and handle errors appropriately.

### MemoryManager

High-level utilities for common memory management tasks.

## Configuration

Set `MEM0_API_KEY` environment variable:

```bash
export MEM0_API_KEY=your-api-key-here
```

## Support

For issues or questions, refer to the main project documentation.

