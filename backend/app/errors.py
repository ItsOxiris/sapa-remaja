"""Consistent error envelope. External messages are generic; no payload echo."""
import logging

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from starlette.exceptions import HTTPException as StarletteHTTPException


class AppError(Exception):
    def __init__(self, status: int, code: str, message: str):
        super().__init__(code)
        self.status, self.code, self.message = status, code, message


def not_found() -> AppError:
    # Same response for "missing" and "not yours" to avoid ID enumeration.
    return AppError(404, "not_found", "Data tidak ditemukan.")


def forbidden(code: str = "forbidden", message: str = "Akses tidak diizinkan.") -> AppError:
    return AppError(403, code, message)


def _env(code: str, message: str, request: Request, extra: dict | None = None) -> dict:
    body = {"error": {"code": code, "message": message,
                      "correlation_id": getattr(request.state, "correlation_id", None)}}
    if extra:
        body["error"].update(extra)
    return body


def install(app: FastAPI) -> None:
    @app.exception_handler(AppError)
    async def _app_error(request: Request, exc: AppError):
        return JSONResponse(_env(exc.code, exc.message, request), status_code=exc.status)

    @app.exception_handler(RequestValidationError)
    async def _validation(request: Request, exc: RequestValidationError):
        # Only field locations — never the submitted values.
        fields = sorted({".".join(str(p) for p in e.get("loc", [])[1:]) for e in exc.errors()})
        return JSONResponse(_env("validation_error", "Input tidak valid.", request, {"fields": fields}),
                            status_code=422)

    @app.exception_handler(StarletteHTTPException)
    async def _http(request: Request, exc: StarletteHTTPException):
        code = {404: "not_found", 405: "method_not_allowed", 401: "unauthenticated"}.get(exc.status_code, "error")
        return JSONResponse(_env(code, "Permintaan tidak dapat diproses.", request), status_code=exc.status_code)

    @app.exception_handler(Exception)
    async def _unhandled(request: Request, exc: Exception):
        logging.getLogger("sapa").error("unhandled_error", extra={"error_type": type(exc).__name__})
        return JSONResponse(_env("internal_error", "Terjadi kesalahan. Coba lagi nanti.", request), status_code=500)
