# Complex Workflow Examples

This directory contains comprehensive, multi-step workflow examples that demonstrate advanced patterns and real-world use cases.

## Master Application Flow - Complete System Workflow

The Ultimate Complete System Workflow - Combines all subsystems with comprehensive error handling and fallback mechanisms.

See [master-application/README.md](./master-application/README.md) for complete documentation.

**20+ Interconnected Steps** covering:
- Master orchestration
- Request validation
- Security (auth, authorization, rate limiting)
- Subsystem routing
- Order processing
- Payment processing
- User management
- Notification management
- Error detection & recovery
- Comprehensive fallback system
- Workflow monitoring
- Audit logging
- Cache management
- Memory integration throughout

**Usage:**
```bash
curl -X POST http://localhost:3000/master/execute \
  -H "Content-Type: application/json" \
  -d '{
    "operation": "process",
    "subsystem": "order",
    "data": {
      "customerId": "user-123",
      "items": [{"id": "prod-1", "price": 99.99, "quantity": 1}],
      "paymentMethod": "credit-card"
    },
    "userId": "user-123",
    "fallbackEnabled": true
  }'
```

---

## Available Workflows

### 1. Data Pipeline Flow (`data-pipeline-flow`) - 4 Steps

Complete ETL workflow with multiple stages:

**Flow:**
```
Source → Processing → Validation → Reporting
         ↓
    Validation (parallel)
```

**Steps:**
1. **DataSource** - Fetches data from external sources (API, database, file)
2. **DataProcessing** - Performs transformations and calculations
3. **DataValidation** - Cleanses and validates data quality
4. **Reporting** - Generates comprehensive reports

**Usage:**
```bash
curl -X POST http://localhost:3000/data-pipeline/source \
  -H "Content-Type: application/json" \
  -d '{
    "sourceType": "api",
    "sourceConfig": {"url": "https://api.example.com/data"}
  }'
```

---

### 2. Approval Flow (`approval-flow`) - 7 Steps

Complete multi-level approval workflow with full lifecycle:

**Flow:**
```
Request → Validator → Router → Notifier → Processor → Escalator → Completer
           ↓            ↓         ↓          ↓           ↓           ↓
        Memory      Memory    Notify    Memory      Timeout    Memory
        Check       Routing   Users     Decision    Handler    Storage
```

**Steps:**
1. **MultiLevelApproval** - Initiates approval request with dynamic levels
2. **ApprovalValidator** - Validates request and checks for duplicates using memory
3. **ApprovalRouter** - Routes to appropriate approvers (memory-based or default)
4. **ApprovalNotifier** - Sends notifications to approvers and requester
5. **ApprovalProcessor** - Processes approval decisions at each level
6. **ApprovalEscalator** - Handles timeouts and escalations
7. **ApprovalCompleter** - Finalizes approval and triggers downstream workflows

**Features:**
- Dynamic approval levels based on amount/type
- Memory-based approver routing from past decisions
- Duplicate detection using memory search
- Parallel approvals at same level
- Automatic escalation on timeout
- Auto-approval for low-value requests after timeout
- Complete notification system
- Memory storage of all decisions

**Usage:**
```bash
curl -X POST http://localhost:3000/approval/request \
  -H "Content-Type: application/json" \
  -d '{
    "requestType": "expense",
    "amount": 15000,
    "requesterId": "user-123",
    "description": "Conference registration",
    "priority": "normal"
  }'
```

---

### 3. Integration Flow (`integration-flow`) - 5 Steps

Complete API orchestration with validation, transformation, and aggregation:

**Flow:**
```
Orchestrator → Validator → [Parallel APIs] → Transformer → Aggregator → Notifier
     ↓            ↓              ↓               ↓              ↓           ↓
  Initiate    Validate      Execute         Transform      Aggregate   Notify
```

**Steps:**
1. **APIOrchestrator** - Initiates orchestration and manages execution strategy
2. **APIValidator** - Validates API configurations before execution
3. **API Calls** - Execute APIs (parallel or sequential)
4. **APITransformer** - Transforms responses to standardized format
5. **APIAggregator** - Aggregates results from all APIs
6. **APINotifier** - Sends notifications about orchestration results

**Features:**
- Parallel/sequential execution strategies
- Pre-execution validation
- Response transformation and normalization
- Real-time aggregation as APIs complete
- Comprehensive error tracking
- Success/failure notifications

**Usage:**
```bash
curl -X POST http://localhost:3000/integration/orchestrate \
  -H "Content-Type: application/json" \
  -d '{
    "strategy": "parallel",
    "apis": [
      {"url": "https://api1.example.com", "name": "API1", "method": "GET"},
      {"url": "https://api2.example.com", "name": "API2", "method": "POST"}
    ]
  }'
```

---

### 4. Analytics Flow (`analytics-flow`) - 6 Steps

Complete analytics pipeline from data collection to reporting:

**Flow:**
```
Collector → Preprocessor → Pipeline → Visualizer → Reporter
    ↓            ↓            ↓           ↓            ↓
  Gather      Clean      Analyze      Visualize    Report
  Data        Data       Statistics   Charts       Store
```

**Steps:**
1. **DataCollector** - Collects data from multiple sources
2. **DataPreprocessor** - Cleans, removes outliers, normalizes data
3. **AnalyticsPipeline** - Performs statistical analysis and generates insights
4. **AnalyticsVisualizer** - Creates visualizations (charts, graphs)
5. **AnalyticsReporter** - Generates comprehensive reports
6. **Memory Storage** - Stores insights for future reference

**Features:**
- Multi-source data collection
- Advanced data preprocessing (outlier removal, normalization)
- Statistical analysis (mean, median, std dev, quartiles)
- Trend detection and analysis
- Automated visualization generation
- Comprehensive reporting
- Memory-based insight storage

---

### 5. Error Recovery Flow (`error-recovery-flow`) - 5 Steps

Complete error detection, classification, and recovery system:

**Flow:**
```
Detector → Classifier → Retrier → Resolver
    ↓          ↓           ↓          ↓
  Detect    Classify    Retry     Resolve
  Error     Error      Attempt    & Learn
```

**Steps:**
1. **ErrorDetector** - Detects errors from various sources
2. **ErrorHandler** - Classifies errors and determines recovery strategy
3. **ErrorRetrier** - Implements retry logic with exponential backoff
4. **ErrorResolver** - Finalizes resolution and stores learnings in memory
5. **Workflow Resume** - Resumes interrupted workflows

**Recovery Strategies:**
- Retry (with exponential backoff, max 3 attempts)
- Fallback (use alternative method)
- Skip (non-critical errors)
- Escalate (critical errors to admin)

**Features:**
- Automatic error detection from multiple sources
- Intelligent error classification (type, severity, category)
- Exponential backoff retry mechanism
- Fallback strategy selection
- Memory-based learning from resolutions
- Workflow resume capability

---

## Workflow Complexity Summary

| Workflow | Steps | Complexity | Features |
|----------|-------|------------|----------|
| Data Pipeline | 4 | High | ETL, Validation, Reporting |
| Approval | 7 | Very High | Multi-level, Memory-based, Escalation |
| Integration | 5 | High | Orchestration, Transformation, Aggregation |
| Analytics | 6 | Very High | Collection, Preprocessing, Analysis, Visualization |
| Error Recovery | 5 | High | Detection, Classification, Retry, Resolution |
| Master Application | 20+ | Complete System | All subsystems, Error handling, Fallbacks |

**Total: 27 interconnected steps across 5 complex workflows**

---

## Advanced Patterns Demonstrated

### 1. Linear Pipeline
```
Step 1 → Step 2 → Step 3 → Step 4
```
Example: Data Pipeline Flow

### 2. Parallel Processing
```
Step 1 → Step 2A
      → Step 2B
      → Step 2C
```
Example: API Orchestrator (parallel strategy)

### 3. Conditional Branching
```
Step 1 → [Condition] → Step 2A (if true)
                    → Step 2B (if false)
```
Example: Multi-Level Approval (based on amount)

### 4. Error Recovery Loop
```
Step 1 → [Error] → Retry → Step 1
                → Fallback → Step 2
                → Escalate → Admin
```
Example: Error Recovery Flow

### 5. Event-Driven Chain
```
Step 1 emits → Step 2 subscribes → Step 3 subscribes → Step 4 subscribes
```
Example: All workflows use event-driven architecture

### 6. Memory-Enhanced Decision Making
```
Step 1 → Memory Search → Step 2 (informed decision) → Memory Store
```
Example: Approval Router, Analytics Reporter

---

## Advanced Features

### Memory Integration
- **Past Decision Insights** - Learn from historical decisions
- **Similar Case Retrieval** - Find similar past cases
- **Outcome Tracking** - Track success/failure patterns
- **Pattern Learning** - Identify recurring patterns

### State Management
- **Cross-Step State Sharing** - Persistent state across steps
- **State Snapshots** - Save/restore workflow state
- **State Aggregation** - Combine state from multiple steps

### Error Handling
- **Automatic Retries** - Exponential backoff retry mechanism
- **Fallback Strategies** - Alternative execution paths
- **Error Classification** - Intelligent error categorization
- **Escalation Paths** - Automatic escalation for critical errors

### Observability
- **Comprehensive Logging** - Detailed logs at each step
- **Execution Tracking** - Track workflow progress
- **Performance Metrics** - Measure step execution times
- **Error Analytics** - Analyze error patterns

---

## Testing Workflows

### Test Data Pipeline
```bash
curl -X POST http://localhost:3000/data-pipeline/source \
  -H "Content-Type: application/json" \
  -d '{"sourceType": "api"}'
```

### Test Approval Flow
```bash
curl -X POST http://localhost:3000/approval/request \
  -H "Content-Type: application/json" \
  -d '{
    "requestType": "expense",
    "amount": 15000,
    "requesterId": "user-123",
    "description": "Conference registration"
  }'
```

### Test Integration Flow
```bash
curl -X POST http://localhost:3000/integration/orchestrate \
  -H "Content-Type: application/json" \
  -d '{
    "strategy": "parallel",
    "apis": [
      {"name": "API1", "url": "https://api1.example.com"},
      {"name": "API2", "url": "https://api2.example.com"}
    ]
  }'
```

---

## Best Practices Demonstrated

1. **Use Events for Loose Coupling** - Steps communicate via events
2. **Store State for Persistence** - Use state for cross-step data
3. **Handle Errors Gracefully** - Implement retry and fallback
4. **Log Comprehensively** - Include context in all logs
5. **Use Memory for Learning** - Store decisions and outcomes
6. **Design for Scalability** - Support parallel execution
7. **Make Flows Observable** - Emit events for monitoring
8. **Validate Early** - Validate inputs before processing
9. **Transform Consistently** - Standardize data formats
10. **Notify Appropriately** - Keep stakeholders informed

---

## Next Steps

- Add more workflow examples
- Implement workflow templates
- Create workflow builder UI
- Add workflow testing framework
- Implement workflow versioning
- Add workflow monitoring dashboard
