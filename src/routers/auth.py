from fastapi import APIRouter, HTTPException, status

from src.schemas import LoginRequest, TokenResponse


ADMIN_USERNAME = "admin"
ADMIN_PASSWORD = "admin"
ADMIN_TOKEN = "admin-token"

router = APIRouter(prefix="/api/auth", tags=["auth"])


@router.post("/login", response_model=TokenResponse)
def login(payload: LoginRequest):
    if payload.username != ADMIN_USERNAME or payload.password != ADMIN_PASSWORD:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Неверный логин или пароль",
        )

    return TokenResponse(token=ADMIN_TOKEN)
