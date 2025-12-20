"""
Step definition and execution
"""

from typing import Optional
from pydantic import BaseModel, Field, ValidationError

from mdwr.types import StepHandler, StepContext, StepDecision


class StepDecisionModel(BaseModel):
    """Pydantic model to enforce explainability"""
    decision: str
    reason: str
    confidence: Optional[float] = Field(None, ge=0, le=1)
    metadata: Optional[dict] = None


class Step:
    """Represents a workflow step"""
    
    def __init__(
        self,
        name: str,
        handler: StepHandler,
        decision_required: bool = False,
    ):
        self.name = name
        self.handler = handler
        self.decision_required = decision_required
    
    async def execute(self, ctx: StepContext) -> Optional[StepDecision]:
        """Execute step with context"""
        result = await self.handler(ctx)
        
        # If decision is required, validate the output
        if self.decision_required:
            if result is None:
                raise ValueError(
                    f'Step "{self.name}" requires a decision but returned None'
                )
            
            # Validate decision structure using Pydantic
            try:
                StepDecisionModel(**result)
            except ValidationError as e:
                raise ValueError(
                    f'Step "{self.name}" must return {{decision, reason, confidence?, metadata?}}: {e}'
                )
        
        return result
    
    def to_canonical(self) -> dict:
        """Convert to canonical format"""
        return {
            "name": self.name,
            "decision_required": self.decision_required,
        }

