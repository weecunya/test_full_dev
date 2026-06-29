from sqlalchemy.orm import Session

from src.crud import (
    create_application,
    delete_application,
    get_application,
    get_applications,
    update_application,
)
from src.schemas import ApplicationCreate, ApplicationPriority, ApplicationStatus, ApplicationUpdate


def test_get_applications_empty_db(db_session: Session):
    items, total = get_applications(db_session)
    assert items == []
    assert total == 0


def test_get_applications_with_filters(db_session: Session):
    for i in range(5):
        create_application(
            db_session,
            ApplicationCreate(
                title=f"App {i}",
                description=f"Desc {i}",
                priority=ApplicationPriority.high if i < 2 else ApplicationPriority.low,
            ),
        )

    items, total = get_applications(db_session, status=ApplicationStatus.new)
    assert total == 5

    items, total = get_applications(db_session, priority=ApplicationPriority.high)
    assert total == 2

    items, total = get_applications(db_session, search="App 1")
    assert total == 1
    assert items[0].title == "App 1"

    items, total = get_applications(db_session, search="Desc")
    assert total == 5


def test_create_application(db_session: Session):
    payload = ApplicationCreate(
        title="New app",
        description="Some description",
        status="in_progress",
        priority="high",
    )
    app = create_application(db_session, payload)
    assert app.id is not None
    assert app.title == "New app"
    assert app.description == "Some description"
    assert app.status == "in_progress"
    assert app.priority == "high"
    assert app.created_at is not None
    assert app.updated_at is not None


def test_update_application(db_session: Session):
    payload = ApplicationCreate(title="Original", priority="low")
    app = create_application(db_session, payload)

    updated = update_application(
        db_session,
        app.id,
        ApplicationUpdate(title="Updated", priority="high"),
    )
    assert updated is not None
    assert updated.title == "Updated"
    assert updated.priority == "high"
    assert updated.description is None

    updated2 = update_application(
        db_session,
        999,
        ApplicationUpdate(title="Nope"),
    )
    assert updated2 is None


def test_delete_application(db_session: Session):
    payload = ApplicationCreate(title="To delete")
    app = create_application(db_session, payload)

    deleted = delete_application(db_session, app.id)
    assert deleted is not None
    assert deleted.id == app.id

    fetched = get_application(db_session, app.id)
    assert fetched is None

    not_found = delete_application(db_session, 999)
    assert not_found is None
