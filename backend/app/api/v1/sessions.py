"""Session authentication endpoints (login, current user, logout)."""
from fastapi import APIRouter, Depends, Request, Response

from app.api.deps import get_current_user
from app.core.config import get_settings
from app.core.security import clear_session_cookie, set_session_cookie
from app.schemas.session import (
    LogoutResponse,
    SessionCreateRequest,
    SessionResponse,
    UserRead,
)
from app.services import auth_service

router = APIRouter(tags=["sessions"])


@router.post("/sessions", response_model=SessionResponse, status_code=201)
def create_session(payload: SessionCreateRequest, response: Response) -> SessionResponse:
    raw_token, user, expires_at = auth_service.login_by_username(payload.username)
    set_session_cookie(response, raw_token)
    return SessionResponse(user=user, expires_at=expires_at)


@router.get("/me", response_model=UserRead)
def get_me(current_user: UserRead = Depends(get_current_user)) -> UserRead:
    return current_user


@router.delete("/sessions/current", response_model=LogoutResponse)
def delete_current_session(
    request: Request,
    response: Response,
    _: UserRead = Depends(get_current_user),
) -> LogoutResponse:
    raw_token = request.cookies.get(get_settings().session_cookie_name)
    revoked = auth_service.logout_session(raw_token)
    clear_session_cookie(response)
    return LogoutResponse(revoked=revoked)
