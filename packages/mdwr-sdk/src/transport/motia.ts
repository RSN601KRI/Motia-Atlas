/**
 * Motia runtime adapter
 * Converts MDWR workflows to Motia Steps
 * 
 * Follows Motia's official format:
 * - https://www.motia.dev/docs/concepts/steps
 * - https://www.motia.dev/docs/concepts/overview
 * - https://www.motia.dev/docs/development-guide/state-management
 */

import { CanonicalWorkflowSpec } from "../types";
import * as fs from "fs/promises";
import * as path from "path";

export interface MotiaStepConfig {
  name: string;
  type: "api" | "event" | "workflow";
  path?: string;
  method?: string;
  emits?: string[];
  subscribes?: string[];
}

export class MotiaAdapter {
  private motiaApiUrl: string;
  private apiKey?: string;

  constructor(motiaApiUrl?: string, apiKey?: string) {
    this.motiaApiUrl = motiaApiUrl || process.env.MOTIA_API_URL || "http://localhost:3000";
    this.apiKey = apiKey || process.env.MOTIA_API_KEY;
  }

  /**
   * Deploy workflow to Motia runtime
   * Converts MDWR workflow to Motia Steps
   */
  async deployWorkflow(spec: CanonicalWorkflowSpec): Promise<void> {
    const motiaSteps = this.convertToMotiaSteps(spec);
    
    // Deploy each step to Motia (all in same workflow directory)
    for (const stepConfig of motiaSteps) {
      await this.deployMotiaStep(stepConfig, spec.workflow);
    }
    
    console.log(`\nWorkflow "${spec.workflow}" deployed successfully!`);
    console.log(`Steps are in: motia-atlas/src/${spec.workflow}/`);
    console.log(`Run 'npm run dev' in motia-atlas directory to see them in Workbench.`);
  }

  /**
   * Convert MDWR workflow to Motia Steps
   */
  private convertToMotiaSteps(spec: CanonicalWorkflowSpec): MotiaStepConfig[] {
    const steps: MotiaStepConfig[] = [];
    
    // First step is an API endpoint
    if (spec.steps.length > 0) {
      steps.push({
        name: `${spec.workflow}_entry`,
        type: "api",
        path: `/workflows/${spec.workflow}/execute`,
        method: "POST",
        emits: [`${spec.workflow}.started`],
      });
    }

    // Convert each MDWR step to Motia event steps
    spec.steps.forEach((step, index) => {
      const stepName = `${spec.workflow}_${step.name}`;
      const previousStep = index > 0 ? spec.steps[index - 1] : null;
      
      steps.push({
        name: stepName,
        type: "event",
        subscribes: previousStep 
          ? [`${spec.workflow}.${previousStep.name}.completed`]
          : [`${spec.workflow}.started`],
        emits: [`${spec.workflow}.${step.name}.completed`],
      });
    });

    return steps;
  }

  /**
   * Deploy a single Motia step
   * Writes step file to motia-atlas/src/{workflow}/ directory
   * Matches actual working structure from motia-atlas project
   */
  private async deployMotiaStep(config: MotiaStepConfig, workflowName: string): Promise<void> {
    // Use motia-atlas/src/{workflow}/ directory (matches working motia-atlas structure)
    const motiaAtlasDir = path.join(process.cwd(), "motia-atlas");
    const srcDir = path.join(motiaAtlasDir, "src", workflowName);
    
    try {
      await fs.mkdir(srcDir, { recursive: true });
    } catch (error) {
      // Directory might already exist
    }
    
    // Generate step file content
    const stepContent = this.generateMotiaStepFile(config, workflowName);
    
    // Determine file extension based on step type
    // TypeScript: .step.ts, JavaScript: .step.js, Python: _step.py
    const fileName = `${config.name.toLowerCase().replace(/_/g, "-")}.step.ts`;
    const filePath = path.join(srcDir, fileName);
    
    // Write step file
    await fs.writeFile(filePath, stepContent, "utf-8");
    
    console.log(`Deployed Motia step: ${fileName}`);
    console.log(`Location: ${filePath}`);
    
    // Motia will auto-discover this file when running 'npm run dev' in motia-atlas
  }

  /**
   * Generate Motia step file content
   * Matches actual working Motia format from motia-atlas project
   */
  private generateMotiaStepFile(config: MotiaStepConfig, workflowName: string): string {
    const stepName = config.name;
    const isApi = config.type === "api";
    
    // Import statement based on step type (matching working format)
    const importStatement = isApi
      ? `import type { ApiRouteConfig, Handlers } from 'motia';`
      : `import type { EventConfig, Handlers } from 'motia';`;
    
    // Config type
    const configType = isApi ? "ApiRouteConfig" : "EventConfig";
    
    // Build config object matching actual Motia format
    const configObj: any = {
      name: config.name,
      type: config.type,
      flows: [`${workflowName}-flow`],
    };

    if (config.path) configObj.path = config.path;
    if (config.method) configObj.method = config.method;
    if (config.emits) configObj.emits = config.emits;
    if (config.subscribes) configObj.subscribes = config.subscribes;

    // Handler signature based on type (matching actual Motia format)
    const handlerSignature = isApi
      ? `export const handler: Handlers['${stepName}'] = async (_, { emit, logger, state }) => {`
      : `export const handler: Handlers['${stepName}'] = async (input, { emit, logger, state }) => {`;
    
    // Handler body - using correct state API: state.get(groupId, key) and state.set(groupId, key, value)
    // Matches actual working format from motia-atlas/src/hello/process_greeting_step.py
    const handlerBody = isApi
      ? `  logger.info('Executing MDWR step: ${stepName}');
  
  // Generate execution ID for this workflow run
  const executionId = Math.random().toString(36).substring(7);
  
  // Load workflow state from Motia's state (using workflow groupId)
  // State API: state.get(groupId, key) - matches working format
  const workflowState = await state.get('mdwr_workflows', executionId) || {
    executionId,
    workflowName: '${workflowName}',
    startedAt: new Date().toISOString()
  };
  
  // Update state with step execution
  workflowState['${stepName}'] = {
    executed: true,
    timestamp: new Date().toISOString()
  };
  
  // State API: state.set(groupId, key, value) - matches working format
  await state.set('mdwr_workflows', executionId, workflowState);
  
  // Emit completion event with state
  if (config.emits) {
    for (const event of config.emits) {
      await emit({
        topic: event,
        data: {
          executionId,
          workflowName: '${workflowName}',
          state: workflowState
        }
      });
    }
  }
  
  return {
    status: 200,
    body: {
      ok: true,
      executionId,
      workflowName: '${workflowName}'
    }
  };`
      : `  logger.info('Executing MDWR step: ${stepName}', { input });
  
  // Extract execution context from input
  const executionId = input?.executionId || Math.random().toString(36).substring(7);
  const workflowName = input?.workflowName || '${workflowName}';
  
  // Load workflow state from Motia's state (using workflow groupId)
  // State API: state.get(groupId, key) - matches working format from process_greeting_step.py
  const workflowState = await state.get('mdwr_workflows', executionId) || {
    executionId,
    workflowName,
    startedAt: new Date().toISOString()
  };
  
  // Update state with step execution
  workflowState['${stepName}'] = {
    executed: true,
    timestamp: new Date().toISOString(),
    input: input
  };
  
  // State API: state.set(groupId, key, value) - matches working format
  await state.set('mdwr_workflows', executionId, workflowState);
  
  // Emit completion event with state
  if (config.emits) {
    for (const event of config.emits) {
      await emit({
        topic: event,
        data: {
          ...input,
          state: workflowState,
          executionId,
          workflowName
        }
      });
    }
  }`;

    return `${importStatement}

export const config: ${configType} = ${JSON.stringify(configObj, null, 2)};

${handlerSignature}
${handlerBody}
};
`;
  }

  /**
   * Emit workflow event
   */
  async emitEvent(event: { topic: string; data: any }): Promise<void> {
    // In production, this would emit to Motia event system
    console.log(`Emitting event: ${event.topic}`, event.data);
  }

  /**
   * Pause execution in Motia
   */
  async pauseExecution(executionId: string, reason: string): Promise<void> {
    // In production, this would call Motia API to pause execution
    console.log(`Pausing execution ${executionId}: ${reason}`);
  }

  /**
   * Resume execution in Motia
   */
  async resumeExecution(executionId: string, resumeData?: Record<string, any>): Promise<void> {
    // In production, this would call Motia API to resume execution
    console.log(`Resuming execution ${executionId}`, resumeData);
  }
}

