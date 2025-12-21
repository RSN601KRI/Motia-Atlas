# Fix for Import Issue

## Problem
When running `npm run dev`, you get:
```
Error [ERR_MODULE_NOT_FOUND]: Cannot find module '.../services/memory.js'
```

## Solution

The import path has been fixed in `src/memory-demo/memory-crud.step.ts`:

**Before:**
```typescript
import { mem0EnhancedService, memoryManager } from '../services/memory'
```

**After:**
```typescript
import { mem0EnhancedService } from '../services/memory/mem0-enhanced.service'
import { memoryManager } from '../services/memory/memory-manager'
```

## Steps to Fix

1. **Clear Motia cache** (if needed):
   ```bash
   rm -rf .motia
   # Or on Windows PowerShell:
   Remove-Item -Recurse -Force .motia
   ```

2. **Restart Motia**:
   ```bash
   npm run dev
   ```

3. **Verify the step is registered**:
   - Check console for: `[REGISTERED] Step (API) src\memory-demo\memory-crud.step.ts registered`
   - Open Workbench at `http://localhost:3000`
   - You should see the `MemoryCRUD` step

## Why This Happens

Motia's TypeScript compiler needs explicit file paths when importing from subdirectories. Using the index file (`../services/memory`) can sometimes cause module resolution issues during compilation.

## Alternative: Use Direct Imports

If you still have issues, you can import directly from the service files:

```typescript
// Instead of:
import { mem0EnhancedService } from '../services/memory'

// Use:
import { mem0EnhancedService } from '../services/memory/mem0-enhanced.service'
```

This is already fixed in the current code.

## Test

After fixing, test the endpoint:

```bash
curl -X POST http://localhost:3000/memory \
  -H "Content-Type: application/json" \
  -d '{
    "operation": "add",
    "userId": "user-123",
    "text": "Test memory",
    "categories": ["test"]
  }'
```

You should get a successful response with the memory ID.

