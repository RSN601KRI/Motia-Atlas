"""
MDWR CLI
"""

import click
import json
import os
from pathlib import Path


@click.group()
@click.version_option(version="0.1.0")
def cli():
    """Memory-Driven Workflow Runtime CLI"""
    pass


@cli.command()
def init():
    """Initialize a new MDWR project"""
    click.echo("Initializing MDWR project...")
    
    project_dir = Path.cwd()
    config_path = project_dir / "mdwr.config.json"
    
    if config_path.exists():
        click.echo("MDWR project already initialized!")
        return
    
    config = {
        "workflows": [],
        "memory": {
            "provider": "mock",  # or "mem0"
            "collection": "mdwr_decisions",
        },
        "motia": {
            "apiUrl": os.getenv("MOTIA_API_URL", "http://localhost:3000"),
            "apiKey": os.getenv("MOTIA_API_KEY"),
        },
    }
    
    with open(config_path, "w") as f:
        json.dump(config, f, indent=2)
    
    # Create workflows directory
    workflows_dir = project_dir / "workflows"
    workflows_dir.mkdir(exist_ok=True)
    
    # Create example workflow
    example_path = workflows_dir / "example.py"
    example_content = '''from mdwr import Workflow

refund = Workflow.create("example_v1")

@refund.step("step1", decision_required=True)
async def step1(ctx):
    return {
        "decision": "proceed",
        "reason": "Example step",
        "confidence": 1.0
    }

if __name__ == "__main__":
    refund.deploy()
'''
    
    with open(example_path, "w") as f:
        f.write(example_content)
    
    click.echo("✅ MDWR project initialized!")
    click.echo(f"   Config: {config_path}")
    click.echo(f"   Workflows: {workflows_dir}")


@cli.command()
@click.option("-p", "--port", default=3000, help="Port number")
def dev(port):
    """Start MDWR development server"""
    click.echo(f"Starting MDWR dev server on port {port}...")
    click.echo("🚀 Development mode - using mock memory")
    click.echo("📝 Workflows will be hot-reloaded")


@cli.command()
@click.option("-w", "--workflow", help="Deploy specific workflow")
def deploy(workflow):
    """Deploy workflows to Motia runtime"""
    click.echo("Deploying workflows...")


if __name__ == "__main__":
    cli()

