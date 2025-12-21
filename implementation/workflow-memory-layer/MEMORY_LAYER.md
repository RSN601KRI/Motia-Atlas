# Memory Layer Orchestration with Mem0

This project implements a memory layer orchestration as an aspect-oriented middleware using [Mem0](https://mem0.ai/). The memory layer automatically:

- **Searches for relevant memories** before request handling
- **Stores conversations as memories** after request handling
- **Enriches context** with memory information for handlers

## Setup

### 1. Install Dependencies

The `mem0ai` package is already installed. If you need to reinstall:

```bash
npm install mem0ai --legacy-peer-deps
```

### 2. Configure API Key

1. Get your Mem0 API key from [Mem0 Dashboard](https://mem0.ai/dashboard)
2. Set the environment variable:

```bash
# Windows (PowerShell)
$env:MEM0_API_KEY="your-api-key-here"

# Linux/Mac
export MEM0_API_KEY="your-api-key-here"

# Or create a .env file (not committed to git)
MEM0_API_KEY=your-api-key-here
```

### 3. Use the Memory Middleware

Add the memory middleware to your API steps:

```typescript
import { memoryMiddleware } from '../middlewares/memory.middleware'

export const config: ApiRouteConfig = {
  // ... other config
  middleware: [memoryMiddleware],
}
```

## Architecture

### Components

1. **Memory Service** (`src/services/memory/mem0.service.ts`)
   - Singleton service for Mem0 operations
   - Handles client initialization
   - Provides methods for add, search, update, delete operations

2. **Memory Middleware** (`middlewares/memory.middleware.ts`)
   - Aspect-oriented middleware that wraps request/response
   - Automatically searches memories before handler execution
   - Automatically stores conversations after handler execution
   - Enriches context with memory information

3. **Type Definitions** (`src/types/memory.d.ts`)
   - Extends Motia context with memory types
   - Provides TypeScript support for memory in handlers

## Usage

### Basic Usage

```typescript
import type { ApiRouteConfig, Handlers } from 'motia'
import { memoryMiddleware } from '../middlewares/memory.middleware'

export const config: ApiRouteConfig = {
  name: 'MyAPI',
  type: 'api',
  path: '/my-endpoint',
  method: 'POST',
  middleware: [memoryMiddleware], // Add memory middleware
  // ... other config
}

export const handler: Handlers['MyAPI'] = async (req, { logger, memory }) => {
  // Access relevant memories
  const relevantMemories = memory?.relevant || []
  
  // Use memories in your logic
  if (relevantMemories.length > 0) {
    logger.info('Found memories', { count: relevantMemories.length })
    // ... use memories
  }
  
  return { status: 200, body: { message: 'Success' } }
}
```

### User ID Extraction

The middleware extracts user ID from the request in this priority order:

1. `x-user-id` header
2. `user-id` header
3. `body.user_id` or `body.userId`
4. `query.user_id` or `query.userId`
5. Default: `'anonymous'`

You can also explicitly set it in your handler:

```typescript
// In your handler, you can access the extracted userId
const userId = memory?.userId || 'anonymous'
```

### Accessing Memories in Handlers

Memories are available in the context object:

```typescript
export const handler = async (req, { memory }) => {
  // Check if memory is available
  if (!memory) {
    // Mem0 not configured or middleware not applied
    return { status: 200, body: { message: 'No memory layer' } }
  }

  // Access relevant memories
  const relevantMemories = memory.relevant
  
  // Each memory has:
  // - id: string (optional)
  // - memory: string (optional) - The memory text
  // - data.memory: string (optional) - Alternative memory text location
  // - user_id: string (optional)
  // - categories: string[] (optional)
  // - created_at: Date (optional)
  // - score: number (optional) - Relevance score
  // - metadata: Record<string, any> (optional)

  // Use the most relevant memory
  if (relevantMemories.length > 0) {
    const topMemory = relevantMemories[0]
    const memoryText = topMemory.memory || topMemory.data?.memory || ''
    // Use memoryText in your logic
  }

  return { status: 200, body: { message: 'Success' } }
}
```

## Direct Service Usage

You can also use the memory service directly in your handlers or services:

```typescript
import { mem0Service } from '../services/memory/mem0.service'

// Add a memory
await mem0Service.addMemory(
  [
    { role: 'user', content: 'I prefer vegetarian food' },
    { role: 'assistant', content: 'I will remember your preference' }
  ],
  'user123',
  { source: 'api', endpoint: '/preferences' }
)

// Search memories
const memories = await mem0Service.searchMemories(
  'What are my dietary preferences?',
  'user123',
  5 // limit
)

// Update a memory
await mem0Service.updateMemory('memory-id', {
  text: 'Updated memory text',
  metadata: { updated: true }
})

// Delete a memory
await mem0Service.deleteMemory('memory-id')
```

## Example

See `src/hello/hello-api-with-memory.step.ts` for a complete example of using the memory middleware.

## Configuration

### Environment Variables

- `MEM0_API_KEY` (required): Your Mem0 API key

### Middleware Behavior

- **Graceful Degradation**: If Mem0 is not configured, the middleware logs a warning and continues without memory operations
- **Error Handling**: Memory search failures don't break the request flow
- **Sensitive Data**: The middleware automatically filters out sensitive fields (password, token, secret, etc.) from memory storage

## Best Practices

1. **User Identification**: Always provide a user ID in your requests (via headers or body) for proper memory isolation
2. **Memory Limits**: The middleware limits search results to 5 most relevant memories by default
3. **Error Handling**: The middleware handles errors gracefully, but you should still handle memory access errors in your handlers
4. **Performance**: Memory operations are async and don't block request handling significantly

## Troubleshooting

### Memory not being stored

- Check that `MEM0_API_KEY` is set correctly
- Verify the API key is valid in Mem0 dashboard
- Check logs for error messages

### No memories found

- Ensure you've made requests that store memories first
- Check that the user ID matches between requests
- Verify the search query is relevant to stored memories

### TypeScript errors

- Ensure `src/types/memory.d.ts` is included in your TypeScript compilation
- The memory types extend the Motia context automatically

## Resources

- [Mem0 Documentation](https://docs.mem0.ai/)
- [Mem0 Quickstart](https://docs.mem0.ai/platform/quickstart)
- [Mem0 Dashboard](https://mem0.ai/dashboard)

