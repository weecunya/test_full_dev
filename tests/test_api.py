import time

from fastapi.testclient import TestClient


#  CRUD


def test_create_application(client: TestClient):
    response = client.post(
        "/api/applications",
        json={
            "title": "New application",
            "description": "Description",
            "status": "new",
            "priority": "high",
        },
    )
    assert response.status_code == 201
    data = response.json()
    assert data["title"] == "New application"
    assert data["description"] == "Description"
    assert data["status"] == "new"
    assert data["priority"] == "high"
    assert "id" in data
    assert "created_at" in data
    assert "updated_at" in data


def test_create_application_validation(client: TestClient):
    response = client.post(
        "/api/applications",
        json={"title": "", "status": "invalid"},
    )
    assert response.status_code == 422

    response2 = client.post(
        "/api/applications",
        json={"title": "ab"},
    )
    assert response2.status_code == 422


def test_list_applications(client: TestClient):
    for i in range(15):
        client.post(
            "/api/applications",
            json={"title": f"App {i}"},
        )

    response = client.get("/api/applications")
    assert response.status_code == 200
    data = response.json()
    assert len(data["items"]) == 10
    assert data["total"] == 15
    assert data["limit"] == 10
    assert data["offset"] == 0

    response2 = client.get("/api/applications?limit=5&offset=5")
    assert response2.status_code == 200
    assert len(response2.json()["items"]) == 5


def test_get_application(client: TestClient, sample_app: dict):
    response = client.get(f"/api/applications/{sample_app['id']}")
    assert response.status_code == 200
    assert response.json()["title"] == sample_app["title"]


def test_get_application_404(client: TestClient):
    response = client.get("/api/applications/999")
    assert response.status_code == 404


def test_update_application(client: TestClient, sample_app: dict):
    response = client.patch(
        f"/api/applications/{sample_app['id']}",
        json={"title": "Updated title", "priority": "high"},
    )
    assert response.status_code == 200
    data = response.json()
    assert data["title"] == "Updated title"
    assert data["priority"] == "high"


def test_delete_application(client: TestClient, sample_app: dict, admin_token: dict):
    response = client.delete(
        f"/api/applications/{sample_app['id']}",
        headers=admin_token,
    )
    assert response.status_code == 200

    response2 = client.get(f"/api/applications/{sample_app['id']}")
    assert response2.status_code == 404


def test_delete_application_no_auth(client: TestClient, sample_app: dict):
    response = client.delete(f"/api/applications/{sample_app['id']}")
    assert response.status_code == 401


# Бизнес-правила


def test_update_done_application_returns_409(client: TestClient, sample_app: dict):
    client.patch(
        f"/api/applications/{sample_app['id']}",
        json={"status": "done"},
    )
    response = client.patch(
        f"/api/applications/{sample_app['id']}",
        json={"title": "Should not work"},
    )
    assert response.status_code == 409
    assert "done" in response.json()["detail"]


def test_delete_done_application_returns_409(
    client: TestClient, sample_app: dict, admin_token: dict
):
    client.patch(
        f"/api/applications/{sample_app['id']}",
        json={"status": "done"},
    )
    response = client.delete(
        f"/api/applications/{sample_app['id']}",
        headers=admin_token,
    )
    assert response.status_code == 409
    assert "done" in response.json()["detail"]


def test_update_status_from_done(client: TestClient, sample_app: dict):
    client.patch(
        f"/api/applications/{sample_app['id']}",
        json={"status": "done"},
    )
    response = client.patch(
        f"/api/applications/{sample_app['id']}",
        json={"status": "new"},
    )
    assert response.status_code == 409


#  Фильтрация, поиск, сортировка

def test_filter_by_status(client: TestClient, sample_app: dict):
    client.post("/api/applications", json={"title": "In progress", "status": "in_progress"})
    client.post("/api/applications", json={"title": "Done app", "status": "done"})

    response = client.get("/api/applications?status=new")
    assert response.status_code == 200
    assert all(item["status"] == "new" for item in response.json()["items"])

    response2 = client.get("/api/applications?status=done")
    assert len(response2.json()["items"]) == 1


def test_filter_by_priority(client: TestClient, sample_app: dict):
    client.post("/api/applications", json={"title": "High", "priority": "high"})
    client.post("/api/applications", json={"title": "Low", "priority": "low"})

    response = client.get("/api/applications?priority=high")
    assert all(item["priority"] == "high" for item in response.json()["items"])


def test_search_by_title(client: TestClient, sample_app: dict):
    client.post("/api/applications", json={"title": "Monitor replacement"})
    client.post("/api/applications", json={"title": "Keyboard repair"})

    response = client.get("/api/applications?search=monitor")
    assert response.status_code == 200
    assert len(response.json()["items"]) == 1
    assert response.json()["items"][0]["title"] == "Monitor replacement"


def test_search_by_description(client: TestClient, sample_app: dict):
    client.post(
        "/api/applications",
        json={"title": "Something", "description": "Urgent issue in office 42"},
    )

    response = client.get("/api/applications?search=office 42")
    assert response.status_code == 200
    assert len(response.json()["items"]) == 1


def test_sort_by_date_asc(client: TestClient):
    r1 = client.post("/api/applications", json={"title": "First"}).json()
    time.sleep(0.01)
    r2 = client.post("/api/applications", json={"title": "Second"}).json()

    response = client.get("/api/applications?sort=created_at_asc&limit=2")
    items = response.json()["items"]
    assert items[0]["id"] == r1["id"]
    assert items[1]["id"] == r2["id"]


def test_sort_by_date_desc(client: TestClient):
    r1 = client.post("/api/applications", json={"title": "First"}).json()
    time.sleep(0.01)
    r2 = client.post("/api/applications", json={"title": "Second"}).json()

    response = client.get("/api/applications?sort=created_at_desc&limit=2")
    items = response.json()["items"]
    assert items[0]["id"] == r2["id"]
    assert items[1]["id"] == r1["id"]


def test_sort_by_priority(client: TestClient):
    client.post("/api/applications", json={"title": "Low", "priority": "low"})
    client.post("/api/applications", json={"title": "High", "priority": "high"})
    client.post("/api/applications", json={"title": "Normal", "priority": "normal"})

    response = client.get("/api/applications?sort=priority_desc")
    items = response.json()["items"]
    priorities = [item["priority"] for item in items[:3]]
    assert priorities == ["high", "normal", "low"]


def test_combined_filters(client: TestClient):
    client.post("/api/applications", json={"title": "Fix monitor", "priority": "high", "status": "new"})
    client.post("/api/applications", json={"title": "Fix monitor", "priority": "low", "status": "new"})
    client.post("/api/applications", json={"title": "Fix keyboard", "priority": "high", "status": "done"})

    response = client.get(
        "/api/applications?search=monitor&priority=high&status=new&sort=created_at_desc"
    )
    assert len(response.json()["items"]) == 1
    assert response.json()["items"][0]["title"] == "Fix monitor"


def test_pagination(client: TestClient):
    for i in range(25):
        client.post("/api/applications", json={"title": f"App {i}"})

    page1 = client.get("/api/applications?limit=10&offset=0")
    assert len(page1.json()["items"]) == 10
    assert page1.json()["total"] == 25

    page2 = client.get("/api/applications?limit=10&offset=10")
    assert len(page2.json()["items"]) == 10

    page3 = client.get("/api/applications?limit=10&offset=20")
    assert len(page3.json()["items"]) == 5


# Auth


def test_login_success(client: TestClient):
    response = client.post(
        "/api/auth/login",
        json={"username": "admin", "password": "admin"},
    )
    assert response.status_code == 200
    data = response.json()
    assert data["token"] == "admin-token"
    assert data["token_type"] == "bearer"


def test_login_wrong_credentials(client: TestClient):
    response = client.post(
        "/api/auth/login",
        json={"username": "admin", "password": "wrong"},
    )
    assert response.status_code == 401


def test_delete_with_valid_token(client: TestClient, sample_app: dict, admin_token: dict):
    response = client.delete(
        f"/api/applications/{sample_app['id']}",
        headers=admin_token,
    )
    assert response.status_code == 200


def test_delete_without_token(client: TestClient, sample_app: dict):
    response = client.delete(f"/api/applications/{sample_app['id']}")
    assert response.status_code == 401


def test_delete_with_invalid_token(client: TestClient, sample_app: dict):
    response = client.delete(
        f"/api/applications/{sample_app['id']}",
        headers={"Authorization": "Bearer wrong-token"},
    )
    assert response.status_code == 401
