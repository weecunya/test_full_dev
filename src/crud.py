from typing import List

from sqlalchemy import case, func, or_, select
from sqlalchemy.orm import Session

from src.models import Application, utc_now
from src.schemas import (
    ApplicationCreate,
    ApplicationPriority,
    ApplicationStatus,
    ApplicationUpdate,
)


def get_applications(
    db: Session,
    offset: int = 0,
    limit: int = 10,
    status: ApplicationStatus | None = None,
    priority: ApplicationPriority | None = None,
    search: str | None = None,
    sort: str = "created_at_desc",
) -> tuple[List[Application], int]:
    filters = []

    if status is not None:
        filters.append(Application.status == status.value)
    if priority is not None:
        filters.append(Application.priority == priority.value)
    if search:
        search_pattern = f"%{search.strip()}%"
        filters.append(
            or_(
                Application.title.ilike(search_pattern),
                Application.description.ilike(search_pattern),
            )
        )

    total_statement = select(func.count()).select_from(Application).where(*filters)
    total = db.execute(total_statement).scalar_one()

    priority_order = case(
        (Application.priority == "high", 1),
        (Application.priority == "normal", 2),
        (Application.priority == "low", 3),
        else_=4,
    )
    sort_columns = {
        "created_at_desc": Application.created_at.desc(),
        "created_at_asc": Application.created_at.asc(),
        "priority_desc": priority_order.asc(),
        "priority_asc": priority_order.desc(),
    }

    statement = (
        select(Application)
        .where(*filters)
        .order_by(sort_columns.get(sort, Application.created_at.desc()))
        .offset(offset)
        .limit(limit)
    )
    items = db.execute(statement).scalars().all()
    return items, total


def get_application(db: Session, application_id: int) -> Application | None:
    return db.query(Application).filter(Application.id == application_id).first()


def create_application(db: Session, payload: ApplicationCreate) -> Application:
    db_application = Application(
        title=payload.title,
        description=payload.description,
        status=payload.status.value,
        priority=payload.priority.value,
    )
    db.add(db_application)
    db.commit()
    db.refresh(db_application)
    return db_application


def delete_application(db: Session, application_id: int) -> Application | None:
    db_application = get_application(db, application_id)
    if db_application is None:
        return None

    db.delete(db_application)
    db.commit()
    return db_application


def update_application(
    db: Session,
    application_id: int,
    payload: ApplicationUpdate,
) -> Application | None:
    db_application = get_application(db, application_id)
    if db_application is None:
        return None

    update_data = payload.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        if hasattr(value, "value"):
            value = value.value
        setattr(db_application, field, value)

    db_application.updated_at = utc_now()
    db.add(db_application)
    db.commit()
    db.refresh(db_application)
    return db_application
