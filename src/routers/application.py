from typing import Annotated

from fastapi import APIRouter, Depends, Header, HTTPException, Query, status
from sqlalchemy.orm import Session

from src.crud import (
    create_application,
    delete_application,
    get_application,
    get_applications,
    update_application,
)
from src.database import get_db
from src.routers.auth import ADMIN_TOKEN
from src.schemas import (
    ApplicationCreate,
    ApplicationListResponse,
    ApplicationPriority,
    ApplicationRead,
    ApplicationStatus,
    ApplicationUpdate,
)


router = APIRouter(prefix="/api/applications", tags=["applications"])

DbSession = Annotated[Session, Depends(get_db)]


def require_admin(authorization: str | None = Header(default=None)) -> None:
    expected = f"Bearer {ADMIN_TOKEN}"
    if authorization != expected:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Удаление доступно только администратору",
        )


@router.get("", response_model=ApplicationListResponse)
def read_applications(
    db: DbSession,
    status_filter: ApplicationStatus | None = Query(default=None, alias="status"),
    priority: ApplicationPriority | None = None,
    search: str | None = Query(default=None, min_length=1, max_length=120),
    sort: str = Query(
        default="created_at_desc",
        pattern="^(created_at_desc|created_at_asc|priority_desc|priority_asc)$",
    ),
    limit: int = Query(default=10, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
):
    items, total = get_applications(
        db,
        offset=offset,
        limit=limit,
        status=status_filter,
        priority=priority,
        search=search,
        sort=sort,
    )
    return ApplicationListResponse(
        items=items,
        total=total,
        limit=limit,
        offset=offset,
    )


@router.post(
    "",
    response_model=ApplicationRead,
    status_code=status.HTTP_201_CREATED,
)
def create_new_application(payload: ApplicationCreate, db: DbSession):
    return create_application(db, payload)


@router.get("/{application_id}", response_model=ApplicationRead)
def read_application(application_id: int, db: DbSession):
    application = get_application(db, application_id)
    if application is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Application not found",
        )
    return application


@router.patch("/{application_id}", response_model=ApplicationRead)
def update_existing_application(
    application_id: int,
    payload: ApplicationUpdate,
    db: DbSession,
):
    existing_application = get_application(db, application_id)
    if existing_application is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Application not found",
        )
    if existing_application.status == "done":
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Заявку в статусе done нельзя редактировать",
        )

    application = update_application(db, application_id, payload)
    if application is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Application not found",
        )
    return application


@router.delete("/{application_id}", response_model=ApplicationRead)
def delete_existing_application(
    application_id: int,
    db: DbSession,
    _: Annotated[None, Depends(require_admin)],
):
    existing_application = get_application(db, application_id)
    if existing_application is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Application not found",
        )
    if existing_application.status == "done":
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Заявку в статусе done нельзя удалить",
        )

    return delete_application(db, application_id)
