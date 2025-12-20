"""
Example: Basic Workflow

A simple 3-step workflow demonstrating MDWR fundamentals:
- Step definition
- Decision structure
- State management
- Step chaining

This example does NOT use memory - perfect for learning basics.
"""

import asyncio
from mdwr import Workflow

basic = Workflow.create("basic_v1")


@basic.step("validate_input", decision_required=True)
async def validate_input(ctx):
    """Step 1: Validate input data"""
    user_id = ctx.input.get("userId")
    amount = ctx.input.get("amount")

    if not user_id or not amount:
        return {
            "decision": "reject",
            "reason": "Missing required fields: userId and amount",
            "confidence": 1.0,
        }

    if amount <= 0:
        return {
            "decision": "reject",
            "reason": "Amount must be greater than zero",
            "confidence": 1.0,
        }

    return {
        "decision": "approve",
        "reason": "Input validation passed",
        "confidence": 1.0,
        "metadata": {
            "userId": user_id,
            "amount": amount,
        },
    }


@basic.step("process_data", decision_required=True)
async def process_data(ctx):
    """Step 2: Process the validated data"""
    # Only runs if previous step approved
    if ctx.state.get("validate_input", {}).get("decision") != "approve":
        return {
            "decision": "skip",
            "reason": "Skipping due to validation failure",
            "confidence": 1.0,
        }

    amount = ctx.input["amount"]
    processed_amount = amount * 1.1  # Example: add 10% fee

    return {
        "decision": "completed",
        "reason": f"Processed amount: ${amount} -> ${processed_amount:.2f}",
        "confidence": 1.0,
        "metadata": {
            "originalAmount": amount,
            "processedAmount": processed_amount,
            "fee": processed_amount - amount,
        },
    }


@basic.step("finalize", decision_required=True)
async def finalize(ctx):
    """Step 3: Finalize the workflow"""
    # Only runs if processing completed
    if ctx.state.get("process_data", {}).get("decision") != "completed":
        return {
            "decision": "skip",
            "reason": "Skipping finalization due to processing failure",
            "confidence": 1.0,
        }

    result = ctx.state.get("process_data", {}).get("metadata", {})

    return {
        "decision": "success",
        "reason": "Workflow completed successfully",
        "confidence": 1.0,
        "metadata": {
            "finalResult": result,
            "completedAt": "2024-01-01T00:00:00Z",  # Use datetime in production
        },
    }


async def main():
    """Deploy and test the workflow"""
    await basic.deploy()
    print("✅ Basic workflow deployed!")
    print("   Run: python -m examples.basic_workflow")


if __name__ == "__main__":
    asyncio.run(main())

