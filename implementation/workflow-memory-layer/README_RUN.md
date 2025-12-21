# 🚀 How to Run the Complete Workflow

## Quick Start (3 Commands)

```bash
# 1. Start Redis
docker-compose up -d redis

# 2. Start Motia (in implementation/workflow-memory-layer)
cd implementation/workflow-memory-layer
npm run dev

# 3. Test the workflow (in a new terminal)
cd implementation/workflow-memory-layer
npm run test:workflow
```

## What You'll See

### When Motia Starts:
```
🚀 Server ready and listening on port 3000
🔗 Open http://localhost:3000 to open workbench 🛠️
```

### When Tests Run:
```
🧪 Starting Memory Workflow Tests
📍 Base URL: http://localhost:3000
👤 User ID: test-user-1234567890

1️⃣ Testing: Add Memory
✅ add
   Memory ID: mem-abc123

2️⃣ Testing: Add Conversation Memory
✅ add-conversation
   Added 2 memories

...

📊 Test Summary
✅ Passed: 10
❌ Failed: 0
📈 Success Rate: 100.0%
```

## Available Endpoints

### Memory CRUD Operations
- **POST** `/memory` - All memory operations

### Original Endpoints
- **GET** `/hello` - Basic hello endpoint
- **GET** `/hello-memory` - Hello with memory middleware

## Test Operations

### 1. Add Memory
```bash
curl -X POST http://localhost:3000/memory \
  -H "Content-Type: application/json" \
  -d '{
    "operation": "add",
    "userId": "user-123",
    "text": "User prefers vegetarian food",
    "categories": ["preferences"],
    "tags": ["vegetarian"]
  }'
```

### 2. Search Memories
```bash
curl -X POST http://localhost:3000/memory \
  -H "Content-Type: application/json" \
  -d '{
    "operation": "search",
    "userId": "user-123",
    "query": "dietary preferences",
    "limit": 5
  }'
```

### 3. Get Statistics
```bash
curl -X POST http://localhost:3000/memory \
  -H "Content-Type: application/json" \
  -d '{
    "operation": "stats",
    "userId": "user-123"
  }'
```

## All Supported Operations

- `add` - Add single memory
- `add-conversation` - Add from conversation
- `add-batch` - Add multiple memories
- `search` - Search with query
- `search-by-category` - Search by category
- `search-by-tags` - Search by tags
- `update` - Update memory
- `add-tags` - Add tags
- `delete` - Delete memory
- `delete-batch` - Delete multiple
- `delete-by-filters` - Delete by filters
- `stats` - Get statistics
- `cleanup` - Cleanup old memories
- `archive` - Archive old memories

## View in Workbench

1. Open `http://localhost:3000` in your browser
2. Navigate to Workbench
3. See:
   - All registered steps
   - Execution logs
   - Event flows
   - Memory operations

## Files Created

- ✅ `src/memory-demo/memory-crud.step.ts` - Memory CRUD API endpoint
- ✅ `test-workflow.ts` - Comprehensive test script
- ✅ `scripts/test-workflow.sh` - Bash test script
- ✅ `scripts/test-workflow.ps1` - PowerShell test script
- ✅ `RUN_WORKFLOW.md` - Detailed run guide
- ✅ `QUICK_START.md` - Quick reference

## Troubleshooting

### Port Already in Use
Motia will automatically use the next available port. Check console output.

### Mem0 Not Configured
Set `MEM0_API_KEY` environment variable for full functionality:
```bash
export MEM0_API_KEY=your-api-key-here
```

### Redis Not Running
```bash
docker ps | grep redis
# If not running:
docker-compose up -d redis
```

## Next Steps

1. ✅ Run the workflow - **You're here!**
2. Explore the Workbench UI
3. Check examples in `src/examples/`
4. Read `MEMORY_OPERATIONS_GUIDE.md` for API details
5. Integrate with your own workflows

## Support

- See `RUN_WORKFLOW.md` for detailed instructions
- See `MEMORY_OPERATIONS_GUIDE.md` for API reference
- See `ENHANCEMENT_SUMMARY.md` for what's new

