#!/usr/bin/env node

/**
 * MDWR CLI
 */

import { Command } from "commander";
import * as fs from "fs";
import * as path from "path";

const program = new Command();

program
  .name("mdwr")
  .description("Memory-Driven Workflow Runtime CLI")
  .version("0.1.0");

program
  .command("init")
  .description("Initialize a new MDWR project")
  .action(async () => {
    console.log("Initializing MDWR project...");
    
    const projectDir = process.cwd();
    const configPath = path.join(projectDir, "mdwr.config.json");
    
    if (fs.existsSync(configPath)) {
      console.log("MDWR project already initialized!");
      return;
    }
    
    const config = {
      workflows: [],
      memory: {
        provider: "mock", // or "mem0"
        collection: "mdwr_decisions",
      },
      motia: {
        apiUrl: process.env.MOTIA_API_URL || "http://localhost:3000",
        apiKey: process.env.MOTIA_API_KEY,
      },
    };
    
    fs.writeFileSync(configPath, JSON.stringify(config, null, 2));
    
    // Create workflows directory
    const workflowsDir = path.join(projectDir, "workflows");
    if (!fs.existsSync(workflowsDir)) {
      fs.mkdirSync(workflowsDir, { recursive: true });
    }
    
    // Create example workflow
    const examplePath = path.join(workflowsDir, "example.ts");
    const exampleContent = `import { Workflow } from "@mdwr/sdk";

const exampleWorkflow = Workflow.create("example_v1")
  .step("step1", async (ctx) => {
    return {
      decision: "proceed",
      reason: "Example step",
      confidence: 1.0
    };
  }, true);

export default exampleWorkflow;
`;
    
    fs.writeFileSync(examplePath, exampleContent);
    
    console.log("✅ MDWR project initialized!");
    console.log(`   Config: ${configPath}`);
    console.log(`   Workflows: ${workflowsDir}`);
  });

program
  .command("dev")
  .description("Start MDWR development server")
  .option("-p, --port <port>", "Port number", "3000")
  .action(async (options) => {
    console.log(`Starting MDWR dev server on port ${options.port}...`);
    console.log("🚀 Development mode - using mock memory");
    console.log("📝 Workflows will be hot-reloaded");
    // In production, this would start a local Motia instance
  });

program
  .command("deploy")
  .description("Deploy workflows to Motia runtime")
  .option("-w, --workflow <name>", "Deploy specific workflow")
  .action(async (options) => {
    console.log("Deploying workflows...");
    // In production, this would:
    // 1. Load workflows
    // 2. Compile to canonical spec
    // 3. Deploy to Motia
  });

program.parse();

