"""FastAPI dependencies for authentication and role-based access control."""
from collections.abc import Callable

from fastapi import Depends, Request

from app.core.config import get_settings
from app.core.exceptions import ForbiddenError
from app.schemas.session import UserRead
from app.services import auth_service


def get_current_user(request: Request) -> UserRead:
    cookie_name = get_settings().session_cookie_name
    raw_token = request.cookies.get(cookie_name)
    return auth_service.authenticate_session(raw_token)


def require_role(*allowed_roles: str) -> Callable[..., UserRead]:
    normalized = frozenset(allowed_roles)

    def _guard(current_user: UserRead = Depends(get_current_user)) -> UserRead:
        if current_user.role not in normalized:
            raise ForbiddenError(
                message="Bạn không có quyền truy cập chức năng này.",
                details={"required_roles": sorted(normalized), "current_role": current_user.role},
            )
        return current_user

    return _guard
