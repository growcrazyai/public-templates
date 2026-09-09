from pydantic import BaseModel, ConfigDict


def to_camel(value: str) -> str:
    head, *tail = value.split("_")
    return head + "".join(part.title() for part in tail)


class ApiModel(BaseModel):
    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True)


class DataEnvelope[T](ApiModel):
    data: T


class PageInfo(ApiModel):
    next_cursor: str | None = None
    has_more: bool = False


class CollectionEnvelope[T](ApiModel):
    data: list[T]
    page_info: PageInfo


class ErrorDetail(ApiModel):
    code: str
    message: str
    fields: dict[str, list[str]] | None = None
    request_id: str


class ErrorEnvelope(ApiModel):
    error: ErrorDetail


ERROR_RESPONSES: dict[int | str, dict[str, object]] = {
    400: {"model": ErrorEnvelope, "description": "Invalid request"},
    404: {"model": ErrorEnvelope, "description": "Resource not found"},
    409: {"model": ErrorEnvelope, "description": "Request conflict"},
    500: {"model": ErrorEnvelope, "description": "Internal error"},
}


def data[T](value: T) -> DataEnvelope[T]:
    return DataEnvelope(data=value)
