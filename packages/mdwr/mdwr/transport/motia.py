"""
Motia runtime adapter
"""

import os
from typing import List, Dict, Any, Optional
import requests

from mdwr.types import CanonicalWorkflowSpec


class MotiaAdapter:
    """Adapter for Motia runtime"""
    
    def __init__(
        self,
        motia_api_url: Optional[str] = None,
        api_key: Optional[str] = None,
    ):
        self.motia_api_url = (
            motia_api_url
            or os.getenv("MOTIA_API_URL", "http://localhost:3000")
        )
        self.api_key = api_key or os.getenv("MOTIA_API_KEY")
    
    async def deploy_workflow(self, spec: CanonicalWorkflowSpec) -> None:
        """Deploy workflow to Motia runtime"""
        motia_steps = self._convert_to_motia_steps(spec)
        
        # Deploy each step to Motia
        for step_config in motia_steps:
            await self._deploy_motia_step(step_config)
    
    def _convert_to_motia_steps(self, spec: CanonicalWorkflowSpec) -> List[Dict[str, Any]]:
        """Convert MDWR workflow to Motia Steps"""
        steps = []
        
        # First step is an API endpoint
        if spec.steps:
            steps.append({
                "name": f"{spec.workflow}_entry",
                "type": "api",
                "path": f"/workflows/{spec.workflow}/execute",
                "method": "POST",
                "emits": [f"{spec.workflow}.started"],
            })
        
        # Convert each MDWR step to Motia event steps
        for i, step in enumerate(spec.steps):
            step_name = f"{spec.workflow}_{step.name}"
            previous_step = spec.steps[i - 1] if i > 0 else None
            
            step_config = {
                "name": step_name,
                "type": "event",
                "subscribes": (
                    [f"{spec.workflow}.{previous_step.name}.completed"]
                    if previous_step
                    else [f"{spec.workflow}.started"]
                ),
                "emits": [f"{spec.workflow}.{step.name}.completed"],
            }
            steps.append(step_config)
        
        return steps
    
    async def _deploy_motia_step(self, config: Dict[str, Any]) -> None:
        """Deploy a single Motia step"""
        step_content = self._generate_motia_step_file(config)
        
        print(f"Deploying Motia step: {config['name']}")
        print(step_content)
        
        # In production, this would:
        # 1. Generate the step file
        # 2. Call Motia API to register the step
        # 3. Handle deployment
    
    def _generate_motia_step_file(self, config: Dict[str, Any]) -> str:
        """Generate Motia step file content"""
        import json
        
        config_str = json.dumps(config, indent=2)
        
        return f"""export const config = {config_str};

export const handler = async (input, {{ emit, logger, state }}) => {{
  // MDWR-generated handler
  // This will be replaced with actual step logic during execution
  logger.info('Executing MDWR step: {config['name']}');
  
  // Emit completion event
  if (config.emits) {{
    for (const event of config.emits) {{
      await emit({{
        topic: event,
        data: input
      }});
    }}
  }}
  
  return {{ status: 200, body: {{ ok: true }} }};
}};
"""
    
    async def emit_event(self, event: Dict[str, Any]) -> None:
        """Emit workflow event"""
        print(f"Emitting event: {event.get('topic')}", event.get('data'))
    
    async def pause_execution(self, execution_id: str, reason: str) -> None:
        """Pause execution in Motia"""
        print(f"Pausing execution {execution_id}: {reason}")
    
    async def resume_execution(
        self,
        execution_id: str,
        resume_data: Optional[Dict[str, Any]] = None,
    ) -> None:
        """Resume execution in Motia"""
        print(f"Resuming execution {execution_id}", resume_data)

