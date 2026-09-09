from contextvars import ContextVar
from uuid import uuid4

import structlog
from fastapi import Request
from starlette.middleware.base import BaseHTTPMiddleware, RequestResponseEndpoint
from starlette.responses import Response

request_id: ContextVar[str] = ContextVar("request_id", default="unassigned")


def configure_logging() -> None:
    structlog.configure(
        processors=[
            structlog.contextvars.merge_contextvars,
            structlog.processors.TimeStamper(fmt="iso", utc=True),
            structlog.processors.JSONRenderer(),
        ]
    )


class RequestContextMiddleware(BaseHTTPMiddleware):
    async def dispatch(self, request: Request, call_next: RequestResponseEndpoint) -> Response:
        current = request.headers.get("x-request-id") or str(uuid4())
        token = request_id.set(current)
        structlog.contextvars.clear_contextvars()
        structlog.contextvars.bind_contextvars(requestId=current)
        try:
            response = await call_next(request)
            response.headers["x-request-id"] = current
            return response
        finally:
            request_id.reset(token)
