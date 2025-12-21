/**
 * Comprehensive Example: Robust Workflow with Middleware
 * 
 * This example demonstrates:
 * - Workflow definition with middleware
 * - Memory integration
 * - Validation
 * - Authentication
 * - Retry logic
 * - Error handling
 * - State management
 */

import { Workflow, createMemoryMiddleware, createValidationMiddleware, createLoggingMiddleware, createRetryMiddleware, composeMiddleware } from "@mdwr/sdk";
import { z } from "zod";

// Input validation schema
const RefundRequestSchema = z.object({
  orderId: z.string().min(1),
  amount: z.number().positive(),
  reason: z.string().min(10),
  userId: z.string().min(1),
  timestamp: z.string().optional(),
});

// Create middleware
const memoryMiddleware = createMemoryMiddleware({
  maxMemories: 5,
  autoStore: true,
});

const validationMiddleware = createValidationMiddleware({
  schema: RefundRequestSchema,
  throwOnFailure: true,
});

const loggingMiddleware = createLoggingMiddleware({
  level: 'info',
  logInput: true,
  logOutput: true,
  logTiming: true,
});

const retryMiddleware = createRetryMiddleware({
  maxAttempts: 3,
  initialDelay: 1000,
  backoffMultiplier: 2,
});

// Compose middleware chain
const workflowMiddleware = composeMiddleware([
  loggingMiddleware,
  validationMiddleware,
  memoryMiddleware,
  retryMiddleware,
]);

// Define the robust workflow
const refundWorkflow = Workflow.create("refund_processing", "2.0")
  .step("validate_request", async (ctx) => {
    // Access validated input (validated by middleware)
    const { orderId, amount, reason, userId } = ctx.input;
    
    // Access relevant memories (enriched by memory middleware)
    const relevantMemories = ctx.memory?.relevant || [];
    
    if (relevantMemories.length > 0) {
      const topMemory = relevantMemories[0];
      ctx.logger?.info?.('Using memory insight', {
        memory: topMemory.memory || topMemory.data?.memory,
        score: topMemory.score,
      });
    }
    
    // Business logic
    const isValid = amount > 0 && reason.length >= 10;
    
    return {
      decision: isValid ? "proceed" : "reject",
      reason: isValid 
        ? "Request validation passed" 
        : "Request validation failed: invalid amount or reason",
      confidence: isValid ? 0.95 : 1.0,
      metadata: {
        orderId,
        amount,
        memoryInsights: relevantMemories.length,
      },
    };
  })
  .use(workflowMiddleware) // Apply middleware to this step
  
  .step("check_inventory", async (ctx) => {
    const { orderId } = ctx.input;
    const previousDecision = ctx.state["validate_request"];
    
    if (previousDecision?.decision !== "proceed") {
      return {
        decision: "skip",
        reason: "Previous step rejected the request",
        confidence: 1.0,
      };
    }
    
    // Simulate inventory check
    const inStock = Math.random() > 0.3; // 70% chance
    
    return {
      decision: inStock ? "available" : "unavailable",
      reason: inStock 
        ? "Item is available for return" 
        : "Item is not available for return",
      confidence: 0.9,
      metadata: {
        orderId,
        inStock,
      },
    };
  })
  .use(workflowMiddleware)
  
  .step("process_refund", async (ctx) => {
    const { orderId, amount, userId } = ctx.input;
    const inventoryCheck = ctx.state["check_inventory"];
    
    if (inventoryCheck?.decision !== "available") {
      return {
        decision: "reject",
        reason: "Cannot process refund: item unavailable",
        confidence: 1.0,
      };
    }
    
    // Simulate refund processing
    const refundId = `REF-${Date.now()}`;
    
    // Emit event for downstream processing
    await ctx.emit({
      topic: "refund.processed",
      data: {
        refundId,
        orderId,
        amount,
        userId,
        timestamp: new Date().toISOString(),
      },
    });
    
    return {
      decision: "approved",
      reason: `Refund processed successfully: ${refundId}`,
      confidence: 0.98,
      metadata: {
        refundId,
        orderId,
        amount,
        processedAt: new Date().toISOString(),
      },
    };
  }, true) // Decision required
  .use(workflowMiddleware);

// Execute the workflow
async function runExample() {
  try {
    const execution = await refundWorkflow.execute({
      orderId: "ORD-12345",
      amount: 99.99,
      reason: "Customer requested refund due to defective product",
      userId: "user-123",
    });
    
    console.log("Workflow execution completed:", {
      executionId: execution.getId(),
      status: execution.getStatus(),
      results: execution.getResults(),
    });
  } catch (error) {
    console.error("Workflow execution failed:", error);
  }
}

// Export for use
export { refundWorkflow, runExample };

