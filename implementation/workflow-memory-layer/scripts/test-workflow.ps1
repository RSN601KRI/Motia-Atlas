# Test Workflow Script (PowerShell)
# Tests the complete memory workflow

$BASE_URL = if ($env:MOTIA_URL) { $env:MOTIA_URL } else { "http://localhost:3000" }
$USER_ID = "test-user-$(Get-Date -Format 'yyyyMMddHHmmss')"

Write-Host "🧪 Starting Memory Workflow Tests" -ForegroundColor Cyan
Write-Host "📍 Base URL: $BASE_URL"
Write-Host "👤 User ID: $USER_ID"
Write-Host ""

$PASSED = 0
$FAILED = 0

function Test-Operation {
    param(
        [string]$Operation,
        [string]$Params,
        [string]$Description
    )
    
    Write-Host "Testing: $Description" -ForegroundColor Yellow
    
    $body = @{
        operation = $Operation
        userId = $USER_ID
    } | ConvertTo-Json
    
    # Merge params if provided
    if ($Params) {
        $paramsObj = $Params | ConvertFrom-Json
        $bodyObj = $body | ConvertFrom-Json
        $bodyObj.PSObject.Properties | ForEach-Object {
            $paramsObj | Add-Member -MemberType NoteProperty -Name $_.Name -Value $_.Value -Force
        }
        $body = $paramsObj | ConvertTo-Json
    }
    
    try {
        $response = Invoke-RestMethod -Uri "$BASE_URL/memory" `
            -Method POST `
            -ContentType "application/json" `
            -Body $body `
            -ErrorAction Stop
        
        if ($response.success) {
            Write-Host "✅ PASSED: $Operation" -ForegroundColor Green
            $script:PASSED++
            return $true
        } else {
            Write-Host "❌ FAILED: $Operation" -ForegroundColor Red
            Write-Host "Response: $($response | ConvertTo-Json)"
            $script:FAILED++
            return $false
        }
    } catch {
        Write-Host "❌ FAILED: $Operation" -ForegroundColor Red
        Write-Host "Error: $($_.Exception.Message)"
        $script:FAILED++
        return $false
    }
    Write-Host ""
}

# Run tests
Write-Host "1️⃣ Testing: Add Memory"
Test-Operation -Operation "add" -Params '{"text":"User prefers vegetarian food","categories":["preferences"],"tags":["vegetarian"]}' -Description "Add single memory"

Write-Host "2️⃣ Testing: Search Memories"
Test-Operation -Operation "search" -Params '{"query":"dietary preferences","limit":5}' -Description "Search memories"

Write-Host "3️⃣ Testing: Get Statistics"
Test-Operation -Operation "stats" -Params '{}' -Description "Get memory statistics"

# Summary
Write-Host ""
Write-Host "📊 Test Summary" -ForegroundColor Cyan
Write-Host "=============="
Write-Host "✅ Passed: $PASSED" -ForegroundColor Green
Write-Host "❌ Failed: $FAILED" -ForegroundColor Red

if ($FAILED -eq 0) {
    exit 0
} else {
    exit 1
}

