/**
 * AI-assisted decisions - Phase 3
 * Use AI to assist in decision making based on memory
 */

import { StepContext, MemoryInsight, StepDecision } from "../types";

export interface AIDecisionOptions {
  model?: string;
  temperature?: number;
  useMemory?: boolean;
  maxInsights?: number;
}

export class AIDecisionAssistant {
  /**
   * Generate AI-assisted decision
   */
  static async assistDecision(
    ctx: StepContext,
    options: AIDecisionOptions = {}
  ): Promise<StepDecision> {
    const {
      model = "gpt-4",
      temperature = 0.3,
      useMemory = true,
      maxInsights = 5,
    } = options;

    // Gather context
    const context = {
      input: ctx.input,
      state: ctx.state,
      execution: ctx.execution,
    };

    // Get memory insights if enabled
    let insights: MemoryInsight[] = [];
    if (useMemory) {
      insights = await ctx.memory.similar({
        situation: `${ctx.execution.workflowId}_${ctx.execution.id}`,
        context: {
          ...ctx.input,
          ...ctx.state,
        },
      });

      insights = insights.slice(0, maxInsights);
    }

    // Build prompt for AI
    const prompt = this.buildDecisionPrompt(context, insights);

    // Call AI (mock implementation - would use OpenAI/Anthropic in production)
    const aiDecision = await this.callAI(prompt, model, temperature);

    // Validate and return decision
    return this.validateDecision(aiDecision);
  }

  /**
   * Build decision prompt for AI
   */
  private static buildDecisionPrompt(
    context: any,
    insights: MemoryInsight[]
  ): string {
    let prompt = `You are a decision assistant for a workflow system. Make a decision based on the following context:\n\n`;
    prompt += `Context: ${JSON.stringify(context, null, 2)}\n\n`;

    if (insights.length > 0) {
      prompt += `Historical Similar Decisions:\n`;
      insights.forEach((insight, i) => {
        prompt += `${i + 1}. Decision: ${insight.decision.decision}\n`;
        prompt += `   Reason: ${insight.decision.reason}\n`;
        prompt += `   Confidence: ${insight.decision.confidence || "N/A"}\n`;
        prompt += `   Similarity: ${insight.similarity.toFixed(2)}\n`;
        if (insight.outcome) {
          prompt += `   Outcome: ${insight.outcome.success ? "Success" : "Failed"}\n`;
        }
        prompt += `\n`;
      });
    }

    prompt += `\nProvide a decision in JSON format:\n`;
    prompt += `{\n`;
    prompt += `  "decision": "your_decision",\n`;
    prompt += `  "reason": "explanation",\n`;
    prompt += `  "confidence": 0.0-1.0\n`;
    prompt += `}\n`;

    return prompt;
  }

  /**
   * Call AI model (mock - replace with actual API call)
   */
  private static async callAI(
    prompt: string,
    model: string,
    temperature: number
  ): Promise<any> {
    // In production, this would call OpenAI, Anthropic, etc.
    // For now, return a mock decision
    console.log(`[AI Assistant] Using model: ${model}`);
    console.log(`[AI Assistant] Prompt length: ${prompt.length}`);

    // Mock response
    return {
      decision: "approve",
      reason: "AI-assisted decision based on context and historical patterns",
      confidence: 0.85,
    };
  }

  /**
   * Validate AI decision
   */
  private static validateDecision(aiDecision: any): StepDecision {
    if (!aiDecision.decision || !aiDecision.reason) {
      throw new Error("AI decision must include decision and reason");
    }

    return {
      decision: aiDecision.decision,
      reason: aiDecision.reason,
      confidence: Math.max(0, Math.min(1, aiDecision.confidence || 0.5)),
      metadata: {
        aiGenerated: true,
        model: aiDecision.model,
      },
    };
  }

  /**
   * Suggest decision improvements
   */
  static async suggestImprovements(
    decision: StepDecision,
    context: StepContext,
    insights: MemoryInsight[]
  ): Promise<string[]> {
    const suggestions: string[] = [];

    // Check confidence
    if (decision.confidence !== undefined && decision.confidence < 0.7) {
      suggestions.push(
        "Consider gathering more context or consulting historical patterns"
      );
    }

    // Check against historical patterns
    if (insights.length > 0) {
      const successfulPatterns = insights.filter(
        (i) => i.outcome?.success === true
      );

      if (successfulPatterns.length > 0) {
        const avgConfidence =
          successfulPatterns.reduce(
            (sum, i) => sum + (i.decision.confidence || 0.5),
            0
          ) / successfulPatterns.length;

        if (
          decision.confidence !== undefined &&
          decision.confidence < avgConfidence - 0.2
        ) {
          suggestions.push(
            `Consider increasing confidence. Historical successful decisions averaged ${avgConfidence.toFixed(2)}`
          );
        }
      }
    }

    return suggestions;
  }
}

