/**
 * Test Workflow Script
 * 
 * Tests the complete memory workflow:
 * 1. Add memories
 * 2. Search memories
 * 3. Update memories
 * 4. Delete memories
 * 5. Get statistics
 */

const BASE_URL = process.env.MOTIA_URL || 'http://localhost:3000'
const USER_ID = 'test-user-' + Date.now()

interface TestResult {
  operation: string
  success: boolean
  result?: any
  error?: string
}

async function testOperation(
  operation: string,
  params: any = {}
): Promise<TestResult> {
  try {
    const response = await fetch(`${BASE_URL}/memory`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        operation,
        userId: USER_ID,
        ...params,
      }),
    })

    const data = await response.json()

    return {
      operation,
      success: response.ok && data.success,
      result: data.result,
      error: data.error,
    }
  } catch (error) {
    return {
      operation,
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    }
  }
}

async function runTests() {
  console.log('🧪 Starting Memory Workflow Tests')
  console.log(`📍 Base URL: ${BASE_URL}`)
  console.log(`👤 User ID: ${USER_ID}\n`)

  const results: TestResult[] = []

  // Test 1: Add Memory
  console.log('1️⃣ Testing: Add Memory')
  const addResult = await testOperation('add', {
    text: 'User prefers vegetarian food and is allergic to nuts',
    categories: ['preferences', 'dietary'],
    tags: ['vegetarian', 'allergies'],
    metadata: { source: 'test', importance: 'high' },
  })
  results.push(addResult)
  console.log(addResult.success ? '✅' : '❌', addResult.operation)
  if (addResult.result?.id) {
    console.log(`   Memory ID: ${addResult.result.id}\n`)
  }

  // Test 2: Add Conversation Memory
  console.log('2️⃣ Testing: Add Conversation Memory')
  const conversationResult = await testOperation('add-conversation', {
    messages: [
      { role: 'user', content: 'I need help with my order' },
      { role: 'assistant', content: 'I can help you. What is your order number?' },
      { role: 'user', content: 'ORD-12345' },
    ],
    categories: ['conversation', 'support'],
    tags: ['order-inquiry'],
  })
  results.push(conversationResult)
  console.log(conversationResult.success ? '✅' : '❌', conversationResult.operation)
  if (conversationResult.result?.count) {
    console.log(`   Added ${conversationResult.result.count} memories\n`)
  }

  // Test 3: Add Batch Memories
  console.log('3️⃣ Testing: Add Batch Memories')
  const batchResult = await testOperation('add-batch', {
    memories: [
      {
        text: 'User likes dark mode interface',
        options: {
          categories: ['preferences', 'ui'],
          tags: ['dark-mode'],
        },
      },
      {
        text: 'User prefers email notifications',
        options: {
          categories: ['preferences', 'notifications'],
          tags: ['email'],
        },
      },
    ],
  })
  results.push(batchResult)
  console.log(batchResult.success ? '✅' : '❌', batchResult.operation)
  if (batchResult.result?.count) {
    console.log(`   Added ${batchResult.result.count} memories\n`)
  }

  // Test 4: Search Memories
  console.log('4️⃣ Testing: Search Memories')
  const searchResult = await testOperation('search', {
    query: 'dietary preferences',
    limit: 5,
    minScore: 0.5,
  })
  results.push(searchResult)
  console.log(searchResult.success ? '✅' : '❌', searchResult.operation)
  if (searchResult.result?.count) {
    console.log(`   Found ${searchResult.result.count} memories\n`)
  }

  // Test 5: Search by Category
  console.log('5️⃣ Testing: Search by Category')
  const categoryResult = await testOperation('search-by-category', {
    categories: ['preferences'],
    limit: 10,
  })
  results.push(categoryResult)
  console.log(categoryResult.success ? '✅' : '❌', categoryResult.operation)
  if (categoryResult.result?.count) {
    console.log(`   Found ${categoryResult.result.count} memories\n`)
  }

  // Test 6: Search by Tags
  console.log('6️⃣ Testing: Search by Tags')
  const tagsResult = await testOperation('search-by-tags', {
    tags: ['vegetarian'],
    limit: 10,
  })
  results.push(tagsResult)
  console.log(tagsResult.success ? '✅' : '❌', tagsResult.operation)
  if (tagsResult.result?.count) {
    console.log(`   Found ${tagsResult.result.count} memories\n`)
  }

  // Test 7: Update Memory (if we have a memory ID)
  if (addResult.result?.id) {
    console.log('7️⃣ Testing: Update Memory')
    const updateResult = await testOperation('update', {
      memoryId: addResult.result.id,
      text: 'User prefers vegetarian food, is allergic to nuts, and prefers organic produce',
      metadata: { verified: true, lastUpdated: new Date().toISOString() },
      mergeMetadata: true,
    })
    results.push(updateResult)
    console.log(updateResult.success ? '✅' : '❌', updateResult.operation)
    console.log('')
  }

  // Test 8: Add Tags
  if (addResult.result?.id) {
    console.log('8️⃣ Testing: Add Tags to Memory')
    const addTagsResult = await testOperation('add-tags', {
      memoryId: addResult.result.id,
      tags: ['verified', 'important'],
    })
    results.push(addTagsResult)
    console.log(addTagsResult.success ? '✅' : '❌', addTagsResult.operation)
    console.log('')
  }

  // Test 9: Get Statistics
  console.log('9️⃣ Testing: Get Memory Statistics')
  const statsResult = await testOperation('stats', {})
  results.push(statsResult)
  console.log(statsResult.success ? '✅' : '❌', statsResult.operation)
  if (statsResult.result) {
    console.log(`   Total: ${statsResult.result.total}`)
    console.log(`   Recent (7 days): ${statsResult.result.recentCount}`)
    console.log(`   By Category:`, statsResult.result.byCategory)
    console.log(`   By Tag:`, statsResult.result.byTag)
    console.log('')
  }

  // Test 10: Archive Old Memories
  console.log('🔟 Testing: Archive Old Memories')
  const archiveResult = await testOperation('archive', {
    olderThanDays: 365, // Should not archive anything we just created
  })
  results.push(archiveResult)
  console.log(archiveResult.success ? '✅' : '❌', archiveResult.operation)
  if (archiveResult.result?.archived !== undefined) {
    console.log(`   Archived: ${archiveResult.result.archived} memories\n`)
  }

  // Summary
  console.log('\n📊 Test Summary')
  console.log('='.repeat(50))
  const passed = results.filter((r) => r.success).length
  const failed = results.filter((r) => !r.success).length
  console.log(`✅ Passed: ${passed}`)
  console.log(`❌ Failed: ${failed}`)
  console.log(`📈 Success Rate: ${((passed / results.length) * 100).toFixed(1)}%`)

  if (failed > 0) {
    console.log('\n❌ Failed Tests:')
    results
      .filter((r) => !r.success)
      .forEach((r) => {
        console.log(`   - ${r.operation}: ${r.error}`)
      })
  }

  return { passed, failed, total: results.length }
}

// Run tests if executed directly
if (import.meta.url === `file://${process.argv[1]}`) {
  runTests()
    .then((summary) => {
      process.exit(summary.failed > 0 ? 1 : 0)
    })
    .catch((error) => {
      console.error('Test execution failed:', error)
      process.exit(1)
    })
}

export { runTests, testOperation }

