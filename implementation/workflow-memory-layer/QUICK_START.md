# Quick Start - Run the Workflow

## 🚀 Quick Start (3 Steps)

### Step 1: Start Redis
```bash
# From project root
docker-compose up -d redis
```

### Step 2: Start Motia
```bash
cd implementation/workflow-memory-layer
npm install
npm run dev
```

Wait for: `🚀 Server ready and listening on port 3000`

### Step 3: Test the Workflow

**Option A: Run Test Script**
```bash
# In a new terminal
cd implementation/workflow-memory-layer
npm run test:workflow
```

**Option B: Test with cURL**
```bash
# Add a memory
curl -X POST http://localhost:3000/memory \
  -H "Content-Type: application/json" \
  -d '{
    "operation": "add",
    "userId": "user-123",
    "text": "User prefers vegetarian food",
    "categories": ["preferences"],
    "tags": ["vegetarian"]
  }'

# Search memories
curl -X POST http://localhost:3000/memory \
  -H "Content-Type: application/json" \
  -d '{
    "operation": "search",
    "userId": "user-123",
    "query": "dietary preferences",
    "limit": 5
  }'

# Get statistics
curl -X POST http://localhost:3000/memory \
  -H "Content-Type: application/json" \
  -d '{
    "operation": "stats",
    "userId": "user-123"
  }'
```

## 📋 Available Operations

The `/memory` endpoint supports these operations:

- `add` - Add single memory
- `add-conversation` - Add from conversation messages
- `add-batch` - Add multiple memories
- `search` - Search with query
- `search-by-category` - Search by category
- `search-by-tags` - Search by tags
- `update` - Update memory
- `add-tags` - Add tags to memory
- `delete` - Delete memory
- `delete-batch` - Delete multiple memories
- `delete-by-filters` - Delete by filters
- `stats` - Get statistics
- `cleanup` - Cleanup old memories
- `archive` - Archive old memories

## 🔍 View in Workbench

Open `http://localhost:3000` to see:
- All registered steps
- Execution logs
- Event flows
- Memory operations

## 📚 More Information

- See `RUN_WORKFLOW.md` for detailed instructions
- See `MEMORY_OPERATIONS_GUIDE.md` for complete API reference
- See `ENHANCEMENT_SUMMARY.md` for what's new

## ⚙️ Optional: Mem0 API Key

For full functionality, set your Mem0 API key:

```bash
export MEM0_API_KEY=your-api-key-here
```

Without it, memory operations will work but may have limited functionality.

