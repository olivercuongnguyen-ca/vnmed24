"""Standardized application exceptions and FastAPI error handlers."""
from typing import Any

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse


class AppError(Exception):
    def __init__(
        self,
        status_code: int,
        code: str,
        message: str,
        details: Any | None = None,
    ) -> None:
        super().__init__(message)
        self.status_code = status_code
        self.code = code
        self.message = message
        self.details = details


class UnauthorizedError(AppError):
    def __init__(self, message: str = "Chưa xác thực hoặc phiên đăng nhập không hợp lệ", code: str = "UNAUTHORIZED", details: Any | None = None) -> None:
        super().__init__(401, code, message, details)


class ForbiddenError(AppError):
    def __init__(self, message: str = "Bạn không có quyền thực hiện thao tác này", code: str = "FORBIDDEN", details: Any | None = None) -> None:
        super().__init__(403, code, message, details)


class NotFoundError(AppError):
    def __init__(self, message: str = "Không tìm thấy tài nguyên yêu cầu", code: str = "NOT_FOUND", details: Any | None = None) -> None:
        super().__init__(404, code, message, details)


class ConflictError(AppError):
    def __init__(self, message: str = "Xung đột trạng thái dữ liệu", code: str = "CONFLICT", details: Any | None = None) -> None:
        super().__init__(409, code, message, details)


class UnsupportedMediaTypeError(AppError):
    def __init__(self, message: str = "Định dạng tệp không được hỗ trợ", code: str = "UNSUPPORTED_MEDIA_TYPE", details: Any | None = None) -> None:
        super().__init__(415, code, message, details)


class UnprocessableEntityError(AppError):
    def __init__(self, message: str = "Dữ liệu không hợp lệ", code: str = "UNPROCESSABLE_ENTITY", details: Any | None = None) -> None:
        super().__init__(422, code, message, details)


def register_exception_handlers(app: FastAPI) -> None:
    @app.exception_handler(AppError)
    async def handle_app_error(_: Request, exc: AppError) -> JSONResponse:
        return JSONResponse(
            status_code=exc.status_code,
            content={
                "error": {
                    "code": exc.code,
                    "message": exc.message,
                    "details": exc.details,
                }
            },
        )

    @app.exception_handler(RequestValidationError)
    async def handle_validation_error(_: Request, exc: RequestValidationError) -> JSONResponse:
        return JSONResponse(
            status_code=422,
            content={
                "error": {
                    "code": "VALIDATION_ERROR",
                    "message": "Dữ liệu đầu vào không hợp lệ",
                    "details": [
                        {key: value for key, value in error.items() if key != "ctx"}
                        for error in exc.errors()
                    ],
                }
            },
        )
