"""
Mem0 integration for MDWR
"""

from typing import Dict, Any, Optional, List
from datetime import datetime
import json

from mdwr.types import (
    MemoryClient,
    StoredDecision,
    MemoryInsight,
    DecisionOutcome,
)


class Mem0MemoryClient(MemoryClient):
    """Mem0-based memory client"""
    
    def __init__(self, mem0_client: Any, collection_name: str = "mdwr_decisions"):
        self.mem0 = mem0_client
        self.collection_name = collection_name
    
    async def store(self, decision: StoredDecision) -> None:
        """Store a decision in Mem0"""
        memory_entry = {
            "workflow_id": decision.workflow_id,
            "workflow_version": decision.workflow_version,
            "step_name": decision.step_name,
            "decision": decision.decision,
            "reason": decision.reason,
            "confidence": decision.confidence,
            "context": json.dumps(decision.context),
            "timestamp": decision.timestamp.isoformat(),
            "execution_id": decision.execution_id,
            "metadata": json.dumps(decision.metadata) if decision.metadata else None,
        }
        
        await self.mem0.add(
            collection=self.collection_name,
            memories=[{
                "user_id": decision.execution_id,
                "memory": self._format_memory_text(decision),
                "metadata": memory_entry,
            }]
        )
    
    async def similar(
        self,
        situation: str,
        context: Optional[Dict[str, Any]] = None,
        cross_workflow: Optional[List[str]] = None,
    ) -> List[MemoryInsight]:
        """Find similar historical decisions"""
        query = self._build_similarity_query(situation, context)
        
        results = await self.mem0.search(
            collection=self.collection_name,
            query=query,
            limit=10,
        )
        
        insights = []
        for result in results:
            decision = self._parse_stored_decision(result.get("metadata", {}))
            similarity = result.get("score", 0.0)
            outcome = None
            if "outcome" in result:
                outcome = self._parse_outcome(result["outcome"])
            
            insights.append(MemoryInsight(
                decision=decision,
                similarity=similarity,
                outcome=outcome,
            ))
        
        return insights
    
    async def query(
        self,
        workflow_id: Optional[str] = None,
        step_name: Optional[str] = None,
        decision: Optional[str] = None,
        limit: Optional[int] = None,
    ) -> List[StoredDecision]:
        """Query stored decisions"""
        filters = {}
        if workflow_id:
            filters["workflow_id"] = workflow_id
        if step_name:
            filters["step_name"] = step_name
        if decision:
            filters["decision"] = decision
        
        results = await self.mem0.get_all(
            collection=self.collection_name,
            filters=filters,
            limit=limit or 100,
        )
        
        return [self._parse_stored_decision(r.get("metadata", {})) for r in results]
    
    async def record_outcome(
        self,
        execution_id: str,
        outcome: DecisionOutcome,
    ) -> None:
        """Record outcome for a decision"""
        decisions = await self.query()
        relevant_decision = next(
            (d for d in decisions if d.execution_id == execution_id),
            None
        )
        
        if relevant_decision:
            await self.mem0.update(
                collection=self.collection_name,
                memory_id=execution_id,
                updates={
                    "outcome": json.dumps({
                        "success": outcome.success,
                        "result": outcome.result,
                        "error": outcome.error,
                        "recorded_at": outcome.recorded_at.isoformat() if outcome.recorded_at else None,
                    }),
                },
            )
    
    def _format_memory_text(self, decision: StoredDecision) -> str:
        return (
            f"Workflow: {decision.workflow_id} v{decision.workflow_version}, "
            f"Step: {decision.step_name}, Decision: {decision.decision}, "
            f"Reason: {decision.reason}, Confidence: {decision.confidence or 'N/A'}, "
            f"Context: {json.dumps(decision.context)}"
        )
    
    def _build_similarity_query(
        self,
        situation: str,
        context: Optional[Dict[str, Any]],
    ) -> str:
        query = f"Situation: {situation}"
        if context:
            query += f", Context: {json.dumps(context)}"
        return query
    
    def _parse_stored_decision(self, metadata: Dict[str, Any]) -> StoredDecision:
        return StoredDecision(
            workflow_id=metadata.get("workflow_id", ""),
            workflow_version=metadata.get("workflow_version", ""),
            step_name=metadata.get("step_name", ""),
            decision=metadata.get("decision", ""),
            reason=metadata.get("reason", ""),
            confidence=metadata.get("confidence"),
            context=json.loads(metadata.get("context", "{}")),
            timestamp=datetime.fromisoformat(metadata.get("timestamp", datetime.now().isoformat())),
            execution_id=metadata.get("execution_id", ""),
            metadata=json.loads(metadata["metadata"]) if metadata.get("metadata") else None,
        )
    
    def _parse_outcome(self, outcome_str: str) -> DecisionOutcome:
        data = json.loads(outcome_str)
        return DecisionOutcome(
            success=data["success"],
            result=data.get("result"),
            error=data.get("error"),
            recorded_at=datetime.fromisoformat(data["recorded_at"]) if data.get("recorded_at") else None,
        )


class MockMemoryClient(MemoryClient):
    """Mock memory client for local development"""
    
    def __init__(self):
        self.storage: List[StoredDecision] = []
    
    async def store(self, decision: StoredDecision) -> None:
        """Store decision in memory"""
        self.storage.append(decision)
    
    async def similar(
        self,
        situation: str,
        context: Optional[Dict[str, Any]] = None,
        cross_workflow: Optional[List[str]] = None,
    ) -> List[MemoryInsight]:
        """Find similar decisions (mock implementation)"""
        from mdwr.types import MemoryInsight
        
        filtered = self.storage
        if cross_workflow:
            filtered = [d for d in filtered if d.workflow_id in cross_workflow]
        
        return [
            MemoryInsight(decision=d, similarity=0.7)
            for d in filtered[:10]
        ]
    
    async def query(
        self,
        workflow_id: Optional[str] = None,
        step_name: Optional[str] = None,
        decision: Optional[str] = None,
        limit: Optional[int] = None,
    ) -> List[StoredDecision]:
        """Query stored decisions"""
        results = self.storage
        if workflow_id:
            results = [d for d in results if d.workflow_id == workflow_id]
        if step_name:
            results = [d for d in results if d.step_name == step_name]
        if decision:
            results = [d for d in results if d.decision == decision]
        
        return results[:limit or 100]

