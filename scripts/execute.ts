/**
 * Execute script for MDWR workflows
 * Executes a workflow with sample input
 */

import { readdir } from "fs/promises";
import { join } from "path";

const workflowName = process.argv[2] || "refund_v1";
const inputFile = process.argv[3];

async function executeWorkflow() {
  const workflowsDir = join(process.cwd(), "workflows");
  
  try {
    const files = await readdir(workflowsDir);
    const workflowFile = files.find(f => 
      f.includes(workflowName) && (f.endsWith(".ts") || f.endsWith(".js"))
    );
    
    if (!workflowFile) {
      console.error(`Workflow ${workflowName} not found`);
      process.exit(1);
    }
    
    const workflowPath = join(workflowsDir, workflowFile);
    const workflowModule = await import(workflowPath);
    const workflow = workflowModule.default;
    
    if (!workflow || typeof workflow.execute !== "function") {
      console.error(`Invalid workflow: ${workflowName}`);
      process.exit(1);
    }
    
    // Load input from file or use default
    let input: any = {
      userId: "u123",
      amount: 120,
      userTier: "gold"
    };
    
    if (inputFile) {
      const inputModule = await import(join(process.cwd(), inputFile));
      input = inputModule.default || inputModule;
    }
    
    console.log(`Executing workflow: ${workflowName}`);
    console.log(`Input:`, JSON.stringify(input, null, 2));
    
    const execution = await workflow.execute(input);
    
    console.log(`\nExecution ID: ${execution.getId()}`);
    console.log(`Status: ${execution.getMetadata().status}`);
    console.log(`State:`, JSON.stringify(execution.getState(), null, 2));
    console.log(`Step Results:`, JSON.stringify(
      Array.from(execution.getStepResults().entries()),
      null,
      2
    ));
  } catch (error) {
    console.error("Execution failed:", error);
    process.exit(1);
  }
}

executeWorkflow();

