from sqlalchemy.orm import Session

from .models import AuditEvent, User


def record(db: Session, actor: User | None, action: str, *, object_type: str | None = None,
           object_ref: str | None = None, org_id: str | None = None, outcome: str = "success",
           detail: str | None = None, correlation_id: str | None = None) -> None:
    """Add an audit event to the current transaction. `detail` must never hold sensitive content."""
    db.add(AuditEvent(
        actor_id=actor.id if actor else None,
        actor_role=actor.role if actor else None,
        action=action, object_type=object_type, object_ref=object_ref,
        org_id=org_id if org_id is not None else (actor.org_id if actor else None),
        outcome=outcome, detail=detail, correlation_id=correlation_id,
    ))
