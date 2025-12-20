"""
Core types for MDWR SDK
"""

from typing import Dict, Any, Optional, List, Callable, Awaitable
from dataclasses import dataclass
from datetime import datetime
from enum import Enum


@dataclass
class StepDecision:
    """Required output for decision steps"""
    decision: str
    reason: str
    confidence: Optional[float] = None
    metadata: Optional[Dict[str, Any]] = None


@dataclass
class StepContext:
    """Context provided to step handlers"""
    input: Any
    state: Dict[str, Any]
    memory: "MemoryClient"
    execution: "ExecutionMetadata"
    
    async def emit(self, event: "WorkflowEvent") -> None:
        """Emit a workflow event"""
        pass


@dataclass
class ExecutionMetadata:
    """Metadata about workflow execution"""
    id: str
    workflow_id: str
    workflow_version: str
    status: "ExecutionStatus"
    started_at: datetime
    paused_at: Optional[datetime] = None
    completed_at: Optional[datetime] = None


class ExecutionStatus(Enum):
    PENDING = "pending"
    RUNNING = "running"
    PAUSED = "paused"
    COMPLETED = "completed"
    FAILED = "failed"


@dataclass
class WorkflowEvent:
    """Workflow event"""
    topic: str
    data: Any
    timestamp: Optional[datetime] = None


StepHandler = Callable[[StepContext], Awaitable[Optional[StepDecision]]]


@dataclass
class StoredDecision:
    """Decision stored in memory"""
    workflow_id: str
    workflow_version: str
    step_name: str
    decision: str
    reason: str
    confidence: Optional[float]
    context: Dict[str, Any]
    timestamp: datetime
    execution_id: str
    metadata: Optional[Dict[str, Any]] = None


@dataclass
class DecisionOutcome:
    """Outcome of a decision"""
    success: bool
    result: Optional[Any] = None
    error: Optional[str] = None
    recorded_at: Optional[datetime] = None


@dataclass
class MemoryInsight:
    """Insight from memory query"""
    decision: StoredDecision
    similarity: float
    outcome: Optional[DecisionOutcome] = None


class MemoryClient:
    """Interface for memory operations"""
    
    async def similar(
        self,
        situation: str,
        context: Optional[Dict[str, Any]] = None,
        cross_workflow: Optional[List[str]] = None,
    ) -> List[MemoryInsight]:
        """Find similar historical decisions"""
        raise NotImplementedError
    
    async def store(self, decision: StoredDecision) -> None:
        """Store a decision in memory"""
        raise NotImplementedError
    
    async def query(
        self,
        workflow_id: Optional[str] = None,
        step_name: Optional[str] = None,
        decision: Optional[str] = None,
        limit: Optional[int] = None,
    ) -> List[StoredDecision]:
        """Query stored decisions"""
        raise NotImplementedError


@dataclass
class ReplayOptions:
    """Options for replaying execution"""
    mode: str  # "exact", "policy-aware", "memory-informed"
    overrides: Optional[Dict[str, Any]] = None


@dataclass
class CanonicalStep:
    """Canonical step representation"""
    name: str
    decision_required: bool = False
    depends_on: Optional[List[str]] = None


@dataclass
class CanonicalWorkflowSpec:
    """Canonical workflow specification"""
    workflow: str
    version: str
    steps: List[CanonicalStep]

