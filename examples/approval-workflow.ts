/**
 * Example: Multi-Level Approval Workflow
 * 
 * Demonstrates:
 * - Multi-step approval chain
 * - Conditional branching based on decisions
 * - Memory-informed approval thresholds
 * - Workflow state management
 * 
 * Use case: Document approval, expense approval, content review, etc.
 */

import { Workflow } from "@mdwr/sdk";

const approvalWorkflow = Workflow.create("approval_v1")
  .step("initial_review", async (ctx) => {
    // Step 1: Initial automated review
    const { documentType, amount, urgency } = ctx.input;

    // Query memory for similar approval decisions
    const insights = await ctx.memory.similar({
      situation: "approval_decision",
      context: {
        documentType,
        amount,
        urgency,
      },
    });

    let decision = "approve";
    let reason = "Passed initial review";
    let confidence = 0.7;

    // Use historical insights
    if (insights.length > 0) {
      const best = insights[0];
      if (best.outcome?.success) {
        decision = best.decision.decision;
        reason = `Based on similar case: ${best.decision.reason}`;
        confidence = Math.min(0.95, (best.decision.confidence || 0.7) + 0.1);
      }
    }

    // Business rules
    if (amount > 10000) {
      decision = "requires_manager";
      reason = "Amount exceeds automatic approval limit";
      confidence = 0.9;
    }

    if (urgency === "high" && amount < 5000) {
      decision = "approve";
      reason = "High urgency, low amount - fast track";
      confidence = 0.85;
    }

    return {
      decision,
      reason,
      confidence,
      metadata: {
        documentType,
        amount,
        urgency,
        similarCases: insights.length,
      },
    };
  }, true)
  .step("manager_review", async (ctx) => {
    // Step 2: Manager review (only if required)
    if (ctx.state.initial_review?.decision !== "requires_manager") {
      return {
        decision: "skip",
        reason: "Manager review not required",
        confidence: 1.0,
      };
    }

    const { managerId, amount } = ctx.input;

    // Query memory for manager decisions
    const insights = await ctx.memory.similar({
      situation: "manager_approval",
      context: {
        managerId,
        amount,
      },
    });

    let decision = "approve";
    let reason = "Manager approved";
    let confidence = 0.8;

    if (insights.length > 0) {
      const best = insights[0];
      decision = best.decision.decision;
      reason = `Manager decision based on history: ${best.decision.reason}`;
      confidence = best.decision.confidence || 0.8;
    }

    // Manager-specific rules
    if (amount > 50000) {
      decision = "requires_director";
      reason = "Amount exceeds manager approval limit";
      confidence = 0.9;
    }

    return {
      decision,
      reason,
      confidence,
      metadata: {
        managerId,
        amount,
        reviewLevel: "manager",
      },
    };
  }, true)
  .step("director_review", async (ctx) => {
    // Step 3: Director review (only if required)
    if (ctx.state.manager_review?.decision !== "requires_director") {
      return {
        decision: "skip",
        reason: "Director review not required",
        confidence: 1.0,
      };
    }

    const { directorId, amount } = ctx.input;

    // Query memory for director decisions
    const insights = await ctx.memory.similar({
      situation: "director_approval",
      context: {
        directorId,
        amount,
      },
    });

    let decision = "approve";
    let reason = "Director approved";
    let confidence = 0.85;

    if (insights.length > 0) {
      const best = insights[0];
      decision = best.decision.decision;
      reason = `Director decision: ${best.decision.reason}`;
      confidence = best.decision.confidence || 0.85;
    }

    return {
      decision,
      reason,
      confidence,
      metadata: {
        directorId,
        amount,
        reviewLevel: "director",
      },
    };
  }, true)
  .step("finalize_approval", async (ctx) => {
    // Step 4: Finalize based on final decision
    const initialDecision = ctx.state.initial_review?.decision;
    const managerDecision = ctx.state.manager_review?.decision;
    const directorDecision = ctx.state.director_review?.decision;

    // Determine final status
    let finalStatus = "pending";
    let reason = "Approval pending";

    if (initialDecision === "approve") {
      finalStatus = "approved";
      reason = "Approved in initial review";
    } else if (managerDecision === "approve") {
      finalStatus = "approved";
      reason = "Approved by manager";
    } else if (directorDecision === "approve") {
      finalStatus = "approved";
      reason = "Approved by director";
    } else if (directorDecision === "reject" || managerDecision === "reject" || initialDecision === "reject") {
      finalStatus = "rejected";
      reason = "Rejected in review process";
    }

    return {
      decision: finalStatus === "approved" ? "success" : "failed",
      reason,
      confidence: 1.0,
      metadata: {
        finalStatus,
        approvalChain: {
          initial: initialDecision,
          manager: managerDecision,
          director: directorDecision,
        },
      },
    };
  }, true);

export default approvalWorkflow;

if (require.main === module) {
  approvalWorkflow.deploy().then(() => {
    console.log("✅ Approval workflow deployed!");
    console.log("   Example input:");
    console.log("   {");
    console.log('     documentType: "expense",');
    console.log('     amount: 5000,');
    console.log('     urgency: "normal",');
    console.log('     managerId: "mgr123",');
    console.log('     directorId: "dir456"');
    console.log("   }");
  });
}

