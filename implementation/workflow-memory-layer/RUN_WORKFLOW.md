# Running the Memory Workflow

This guide explains how to run and test the complete memory workflow.

## Prerequisites

1. **Redis Running**: Make sure Redis is running (for Motia)
   ```bash
   docker-compose up -d redis
   # Or use existing Redis instance
   ```

2. **Mem0 API Key** (Optional but recommended):
   ```bash
   export MEM0_API_KEY=your-api-key-here
   # Or create .env file
   ```

3. **Node.js Dependencies**:
   ```bash
   cd implementation/workflow-memory-layer
   npm install
   ```

## Step 1: Start Motia Development Server

```bash
cd implementation/workflow-memory-layer
npm run dev
```

This will start:
- Motia runtime on `http://localhost:3000` (or next available port)
- Workbench UI for visualization

Wait for the server to start and you should see:
```
🚀 Server ready and listening on port 3000
🔗 Open http://localhost:3000 to open workbench 🛠️
```

## Step 2: Test the Workflow

### Option A: Using the Test Script (TypeScript)

```bash
# Make sure Motia is running first
npm run test:workflow
```

Or run directly:
```bash
npx tsx test-workflow.ts
```

### Option B: Using cURL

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

### Option C: Using PowerShell Script

```powershell
cd implementation/workflow-memory-layer
.\scripts\test-workflow.ps1
```

### Option D: Using Bash Script

```bash
cd implementation/workflow-memory-layer
chmod +x scripts/test-workflow.sh
./scripts/test-workflow.sh
```

## Step 3: Test Individual Operations

### Add Memory

```bash
curl -X POST http://localhost:3000/memory \
  -H "Content-Type: application/json" \
  -d '{
    "operation": "add",
    "userId": "user-123",
    "text": "User prefers vegetarian food and is allergic to nuts",
    "categories": ["preferences", "dietary"],
    "tags": ["vegetarian", "allergies"],
    "metadata": {"source": "profile", "importance": "high"}
  }'
```

### Add Conversation Memory

```bash
curl -X POST http://localhost:3000/memory \
  -H "Content-Type: application/json" \
  -d '{
    "operation": "add-conversation",
    "userId": "user-123",
    "messages": [
      {"role": "user", "content": "I need help with my order"},
      {"role": "assistant", "content": "I can help you. What is your order number?"}
    ],
    "categories": ["conversation", "support"],
    "tags": ["order-inquiry"]
  }'
```

### Search Memories

```bash
curl -X POST http://localhost:3000/memory \
  -H "Content-Type: application/json" \
  -d '{
    "operation": "search",
    "userId": "user-123",
    "query": "dietary preferences",
    "limit": 5,
    "minScore": 0.7
  }'
```

### Search by Category

```bash
curl -X POST http://localhost:3000/memory \
  -H "Content-Type: application/json" \
  -d '{
    "operation": "search-by-category",
    "userId": "user-123",
    "categories": ["preferences"],
    "limit": 10
  }'
```

### Update Memory

```bash
curl -X POST http://localhost:3000/memory \
  -H "Content-Type: application/json" \
  -d '{
    "operation": "update",
    "userId": "user-123",
    "memoryId": "memory-id-here",
    "text": "Updated memory text",
    "metadata": {"verified": true},
    "mergeMetadata": true
  }'
```

### Delete Memory

```bash
curl -X POST http://localhost:3000/memory \
  -H "Content-Type: application/json" \
  -d '{
    "operation": "delete",
    "userId": "user-123",
    "memoryId": "memory-id-here"
  }'
```

### Get Statistics

```bash
curl -X POST http://localhost:3000/memory \
  -H "Content-Type: application/json" \
  -d '{
    "operation": "stats",
    "userId": "user-123"
  }'
```

## Step 4: View in Workbench

1. Open `http://localhost:3000` in your browser
2. Navigate to the Workbench
3. You should see:
   - All registered steps (including `MemoryCRUD`)
   - Event flows
   - Execution logs

## Step 5: Test with Memory Middleware

The original hello endpoint with memory middleware:

```bash
curl http://localhost:3000/hello-memory?userId=user-123
```

This will:
1. Search for relevant memories
2. Execute the handler
3. Store the conversation as memory

## Complete Test Workflow

1. **Start Services**:
   ```bash
   # Terminal 1: Start Redis
   docker-compose up -d redis
   
   # Terminal 2: Start Motia
   cd implementation/workflow-memory-layer
   npm run dev
   ```

2. **Run Tests**:
   ```bash
   # Terminal 3: Run test script
   npm run test:workflow
   # Or use the TypeScript test file
   npx tsx test-workflow.ts
   ```

3. **Verify Results**:
   - Check console output for test results
   - Check Workbench for step executions
   - Check logs for any errors

## Troubleshooting

### Port Already in Use

If port 3000 is in use, Motia will automatically use the next available port. Check the console output for the actual port.

### Mem0 Not Configured

If `MEM0_API_KEY` is not set, the memory operations will fail gracefully. Set it to enable full functionality:

```bash
export MEM0_API_KEY=your-api-key-here
```

### Redis Connection Issues

Make sure Redis is running and accessible:

```bash
docker ps | grep redis
redis-cli ping  # Should return PONG
```

### Step Not Found

Make sure the step file is in the correct location:
- `src/memory-demo/memory-crud.step.ts`

Motia auto-discovers steps from the `src/` directory.

## Expected Output

When running tests, you should see:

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
==================================================
✅ Passed: 10
❌ Failed: 0
📈 Success Rate: 100.0%
```

## Next Steps

- Explore the Workbench UI
- Check the examples in `src/examples/memory-operations.example.ts`
- Read `MEMORY_OPERATIONS_GUIDE.md` for detailed usage
- Integrate with your own workflows

