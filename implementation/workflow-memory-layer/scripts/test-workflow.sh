#!/bin/bash

# Test Workflow Script
# Tests the complete memory workflow

set -e

BASE_URL="${MOTIA_URL:-http://localhost:3000}"
USER_ID="test-user-$(date +%s)"

echo "🧪 Starting Memory Workflow Tests"
echo "📍 Base URL: $BASE_URL"
echo "👤 User ID: $USER_ID"
echo ""

# Colors
GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Test counter
PASSED=0
FAILED=0

# Test function
test_operation() {
    local operation=$1
    local params=$2
    local description=$3
    
    echo "Testing: $description"
    
    response=$(curl -s -X POST "$BASE_URL/memory" \
        -H "Content-Type: application/json" \
        -d "{\"operation\":\"$operation\",\"userId\":\"$USER_ID\",$params}")
    
    if echo "$response" | grep -q '"success":true'; then
        echo -e "${GREEN}✅ PASSED${NC}: $operation"
        ((PASSED++))
        return 0
    else
        echo -e "${RED}❌ FAILED${NC}: $operation"
        echo "Response: $response"
        ((FAILED++))
        return 1
    fi
    echo ""
}

# Run tests
echo "1️⃣ Testing: Add Memory"
test_operation "add" '{"text":"User prefers vegetarian food","categories":["preferences"],"tags":["vegetarian"]}' "Add single memory"

echo "2️⃣ Testing: Search Memories"
test_operation "search" '{"query":"dietary preferences","limit":5}' "Search memories"

echo "3️⃣ Testing: Get Statistics"
test_operation "stats" '{}' "Get memory statistics"

# Summary
echo ""
echo "📊 Test Summary"
echo "=============="
echo -e "${GREEN}✅ Passed: $PASSED${NC}"
echo -e "${RED}❌ Failed: $FAILED${NC}"

if [ $FAILED -eq 0 ]; then
    exit 0
else
    exit 1
fi

