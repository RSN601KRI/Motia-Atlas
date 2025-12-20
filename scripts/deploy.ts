/**
 * Deploy script for MDWR workflows
 * Converts MDWR workflows to Motia Steps and deploys them
 */

import { readdir } from "fs/promises";
import { join } from "path";

async function deployWorkflows() {
  const workflowsDir = join(process.cwd(), "workflows");
  
  try {
    const files = await readdir(workflowsDir);
    const workflowFiles = files.filter(f => f.endsWith(".ts") || f.endsWith(".js"));
    
    console.log(`Found ${workflowFiles.length} workflow(s) to deploy`);
    
    for (const file of workflowFiles) {
      try {
        const workflowPath = join(workflowsDir, file);
        const workflowModule = await import(workflowPath);
        const workflow = workflowModule.default;
        
        if (workflow && typeof workflow.deploy === "function") {
          console.log(`Deploying workflow from ${file}...`);
          await workflow.deploy();
          console.log(`Successfully deployed workflow from ${file}`);
        } else {
          console.warn(`Skipping ${file}: not a valid workflow`);
        }
      } catch (error) {
        console.error(`Error deploying workflow from ${file}:`, error);
      }
    }
    
    console.log("Deployment complete!");
    console.log("Access workflows at: http://localhost:3000/workflows/");
  } catch (error) {
    console.error("Deployment failed:", error);
    process.exit(1);
  }
}

deployWorkflows();

