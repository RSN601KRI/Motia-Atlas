"""
Workflow execution lifecycle
"""

import uuid
from typing import Optional, Dict, Any
from datetime import datetime

from typing import Optional, Dict, Any, Union
from mdwr.types import (
    ExecutionMetadata,
    ExecutionStatus,
    StepContext,
    StepDecision,
    ReplayOptions,
    StoredDecision,
)
from mdwr.workflow.workflow import Workflow
from mdwr.step.step import Step
from mdwr.memory.mem0 import Mem0MemoryClient, MockMemoryClient
from mdwr.transport.motia import MotiaAdapter


class Execution:
    """Represents a workflow execution"""
    
    def __init__(
        self,
        workflow: Workflow,
        input_data: Any,
        execution_id: Optional[str] = None,
        memory_client: Optional[Union[Mem0MemoryClient, MockMemoryClient]] = None,
    ):
        self.id = execution_id or str(uuid.uuid4())
        self.workflow = workflow
        self.input = input_data
        self.state: Dict[str, Any] = {}
        self.memory_client = memory_client or MockMemoryClient()
        self.motia_adapter = MotiaAdapter()
        self.current_step_index = 0
        self.step_results: Dict[str, StepDecision] = {}
        
        self.metadata = ExecutionMetadata(
            id=self.id,
            workflow_id=workflow.id,
            workflow_version=workflow.version,
            status=ExecutionStatus.PENDING,
            started_at=datetime.now(),
        )
    
    @classmethod
    async def create(cls, workflow: Workflow, input_data: Any) -> "Execution":
        """Create and start a new execution"""
        execution = cls(workflow, input_data)
        await execution.start()
        return execution
    
    @classmethod
    async def get_by_id(
        cls,
        execution_id: str,
        workflow: Workflow,
    ) -> Optional["Execution"]:
        """Get execution by ID"""
        # In real implementation, fetch from Motia/MDWR control plane
        return None
    
    async def start(self) -> None:
        """Start execution"""
        self.metadata.status = ExecutionStatus.RUNNING
        
        steps = self.workflow.steps
        
        for i, step in enumerate(steps):
            self.current_step_index = i
            
            try:
                result = await self._execute_step(step)
                if result:
                    self.step_results[step.name] = result
            except Exception as error:
                self.metadata.status = ExecutionStatus.FAILED
                raise error
        
        self.metadata.status = ExecutionStatus.COMPLETED
        self.metadata.completed_at = datetime.now()
    
    async def _execute_step(self, step: Step) -> Optional[StepDecision]:
        """Execute a single step"""
        ctx = StepContext(
            input=self.input,
            state=self.state,
            memory=self.memory_client,
            execution=self.metadata,
        )
        
        # Add emit method to context
        async def emit(event):
            await self.motia_adapter.emit_event(event)
        ctx.emit = emit
        
        result = await step.execute(ctx)
        
        # Automatically store decision in memory
        if result and step.decision_required:
            decision = StoredDecision(
                workflow_id=self.workflow.id,
                workflow_version=self.workflow.version,
                step_name=step.name,
                decision=result.decision,
                reason=result.reason,
                confidence=result.confidence,
                context={
                    "input": self.input,
                    "state": self.state,
                    "step_results": self.step_results,
                },
                timestamp=datetime.now(),
                execution_id=self.id,
                metadata=result.metadata,
            )
            await self.memory_client.store(decision)
        
        # Update state with step result
        self.state[step.name] = result
        
        return result
    
    async def pause(self, reason: str) -> None:
        """Pause execution"""
        if self.metadata.status != ExecutionStatus.RUNNING:
            raise ValueError(f"Cannot pause execution in status: {self.metadata.status}")
        
        self.metadata.status = ExecutionStatus.PAUSED
        self.metadata.paused_at = datetime.now()
        
        await self.motia_adapter.pause_execution(self.id, reason)
    
    async def resume(self, resume_data: Optional[Dict[str, Any]] = None) -> None:
        """Resume execution"""
        if self.metadata.status != ExecutionStatus.PAUSED:
            raise ValueError(f"Cannot resume execution in status: {self.metadata.status}")
        
        self.metadata.status = ExecutionStatus.RUNNING
        
        # Merge resume data into state
        if resume_data:
            self.state.update(resume_data)
        
        # Continue from current step
        steps = self.workflow.steps
        for i in range(self.current_step_index, len(steps)):
            self.current_step_index = i
            step = steps[i]
            
            try:
                result = await self._execute_step(step)
                if result:
                    self.step_results[step.name] = result
            except Exception as error:
                self.metadata.status = ExecutionStatus.FAILED
                raise error
        
        self.metadata.status = ExecutionStatus.COMPLETED
        self.metadata.completed_at = datetime.now()
    
    async def replay(self, options: ReplayOptions) -> "Execution":
        """Replay execution with different modes"""
        new_input = self.input
        new_state = self.state.copy()
        
        if options.mode == "exact":
            new_input = self.input
        elif options.mode == "policy-aware":
            if options.overrides:
                new_state.update(options.overrides)
        elif options.mode == "memory-informed":
            # Query memory for similar decisions
            steps = self.workflow.steps
            for step in steps:
                if step.decision_required:
                    insights = await self.memory_client.similar(
                        situation=f"{self.workflow.id}_{step.name}",
                        context={
                            "input": self.input,
                            "state": self.state,
                        },
                    )
                    
                    # Use insights to inform replay
                    if insights and insights[0].outcome:
                        best_insight = insights[0]
                        if best_insight.outcome.success:
                            new_state[f"{step.name}_informed"] = best_insight.decision
        
        # Create new execution with modified input/state
        new_execution = Execution(
            self.workflow,
            new_input,
            memory_client=self.memory_client,
        )
        new_execution.state = new_state
        await new_execution.start()
        
        return new_execution

