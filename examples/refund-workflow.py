"""
Example: Refund Workflow
Demonstrates MDWR with decision memory
"""

import asyncio
from mdwr import Workflow

refund = Workflow.create("refund_v1")


@refund.step("evaluate_risk", decision_required=True)
async def evaluate_risk(ctx):
    # Query memory for similar decisions
    insights = await ctx.memory.similar(
        situation="refund_decision",
        context={
            "amount": ctx.input["amount"],
            "userTier": ctx.input.get("userTier", "standard"),
        },
    )

    # Use historical insights to inform decision
    decision = "approve"
    reason = "Standard approval"
    confidence = 0.8

    if insights:
        best_insight = insights[0]
        if best_insight.outcome and best_insight.outcome.success:
            decision = best_insight.decision.decision
            reason = f"Based on similar successful decision: {best_insight.decision.reason}"
            confidence = min(0.95, (best_insight.decision.confidence or 0.8) + 0.1)

    # Business logic
    if ctx.input["amount"] > 1000:
        decision = "manual_review"
        reason = "High amount requires manual review"
        confidence = 0.9

    return {
        "decision": decision,
        "reason": reason,
        "confidence": confidence,
        "metadata": {
            "similarDecisions": len(insights),
            "amount": ctx.input["amount"],
        },
    }


@refund.step("issue_refund", decision_required=True)
async def issue_refund(ctx):
    # Only execute if previous step approved
    if ctx.state.get("evaluate_risk", {}).get("decision") != "approve":
        return {
            "decision": "skip",
            "reason": "Refund not approved in risk evaluation",
            "confidence": 1.0,
        }

    # Issue refund logic
    print(f"Issuing refund of ${ctx.input['amount']} to user {ctx.input['userId']}")

    return {
        "decision": "completed",
        "reason": "Refund issued successfully",
        "confidence": 1.0,
    }


async def main():
    # Deploy workflow
    await refund.deploy()
    print("Refund workflow deployed!")

    # Example execution
    execution = await refund.execute({
        "userId": "u123",
        "amount": 120,
        "userTier": "gold",
    })

    print(f"Execution ID: {execution.id}")
    print(f"Status: {execution.metadata.status}")


if __name__ == "__main__":
    asyncio.run(main())

