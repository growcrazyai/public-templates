from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse

from src.logging import request_id


class AppError(Exception):
    def __init__(
        self,
        status: int,
        code: str,
        message: str,
        fields: dict[str, list[str]] | None = None,
    ) -> None:
        self.status = status
        self.code = code
        self.message = message
        self.fields = fields
        super().__init__(message)


def _payload(error: AppError) -> dict[str, object]:
    detail: dict[str, object] = {
        "code": error.code,
        "message": error.message,
        "requestId": request_id.get(),
    }
    if error.fields:
        detail["fields"] = error.fields
    return {"error": detail}


def install_error_handlers(app: FastAPI) -> None:
    @app.exception_handler(AppError)
    async def app_error_handler(_request: Request, error: AppError) -> JSONResponse:
        return JSONResponse(status_code=error.status, content=_payload(error))

    @app.exception_handler(RequestValidationError)
    async def validation_error_handler(
        _request: Request, error: RequestValidationError
    ) -> JSONResponse:
        fields: dict[str, list[str]] = {}
        for issue in error.errors():
            key = str(issue["loc"][-1])
            fields.setdefault(key, []).append(str(issue["msg"]))
        return JSONResponse(
            status_code=400,
            content=_payload(
                AppError(400, "validation_error", "Request validation failed", fields)
            ),
        )

    @app.exception_handler(Exception)
    async def internal_error_handler(_request: Request, _error: Exception) -> JSONResponse:
        return JSONResponse(
            status_code=500,
            content=_payload(AppError(500, "internal_error", "The request could not be completed")),
        )
