/**
 * Memory Service Exports
 * 
 * Provides unified access to all memory operations
 */

// Enhanced service with full CRUD
export {
  Mem0EnhancedService,
  mem0EnhancedService,
  type MemoryAddOptions,
  type MemorySearchOptions,
  type MemoryUpdateOptions,
  type MemoryDeleteOptions,
  type MemoryStats,
} from './mem0-enhanced.service'

// Original service (for backward compatibility)
export { Mem0Service, mem0Service } from './mem0.service'

// Memory manager for high-level operations
export { MemoryManager, memoryManager, type MemoryLifecycleOptions } from './memory-manager'

