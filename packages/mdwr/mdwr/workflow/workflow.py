"""
Workflow definition and management
"""

from typing import Optional, List
import functools

from typing import Optional
from mdwr.types import StepHandler, CanonicalWorkflowSpec, CanonicalStep
from mdwr.step import Step
from mdwr.execution import Execution
from mdwr.transport.motia import MotiaAdapter


class Workflow:
    """Represents a workflow definition"""
    
    def __init__(self, workflow_id: str, version: str = "1.0"):
        self.id = workflow_id
        self.version = version
        self.steps: List[Step] = []
        self.motia_adapter = MotiaAdapter()
    
    @classmethod
    def create(cls, workflow_id: str, version: str = "1.0") -> "Workflow":
        """Create a new workflow"""
        return cls(workflow_id, version)
    
    def step(
        self,
        name: str,
        decision_required: bool = False,
    ):
        """Decorator to add a step to the workflow"""
        def decorator(handler: StepHandler):
            step = Step(name, handler, decision_required)
            self.steps.append(step)
            return handler
        return decorator
    
    async def execute(self, input_data: dict) -> Execution:
        """Execute workflow with input"""
        execution = Execution(self, input_data)
        await execution.start()
        return execution
    
    async def deploy(self) -> None:
        """Deploy workflow to Motia runtime"""
        spec = self.to_canonical()
        await self.motia_adapter.deploy_workflow(spec)
    
    def to_canonical(self) -> CanonicalWorkflowSpec:
        """Convert to canonical workflow specification"""
        from mdwr.types import CanonicalWorkflowSpec, CanonicalStep
        
        return CanonicalWorkflowSpec(
            workflow=self.id,
            version=self.version,
            steps=[
                CanonicalStep(
                    name=step.name,
                    decision_required=step.decision_required,
                )
                for step in self.steps
            ],
        )
    
    async def get_execution(self, execution_id: str) -> Optional[Execution]:
        """Get execution by ID"""
        return await Execution.get_by_id(execution_id, self)

