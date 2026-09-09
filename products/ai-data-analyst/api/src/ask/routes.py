from collections.abc import Iterator

from fastapi import APIRouter
from fastapi.responses import StreamingResponse

from src.ask.models import AskAnswer, AskAnswerEnvelope, AskRequest
from src.ask.service import stream_events
from src.db.engine import Repository
from src.envelope import ERROR_RESPONSES, CollectionEnvelope, PageInfo
from src.errors import AppError


def create_routes(repository: Repository) -> APIRouter:
    router = APIRouter(prefix="/api/ask", tags=["ask"])
    failed_provider_questions: set[str] = set()

    @router.get("", response_model=CollectionEnvelope[AskAnswer], responses=ERROR_RESPONSES)
    def history() -> CollectionEnvelope[AskAnswer]:
        answers = repository.list_answers()
        return CollectionEnvelope(data=answers, page_info=PageInfo(has_more=False))

    @router.post(
        "",
        responses={
            **ERROR_RESPONSES,
            200: {
                "description": "Grounding progress, narrative tokens, and the persisted answer",
                "content": {"text/event-stream": {"schema": {"type": "string"}}},
            },
            503: {"description": "Deterministic provider failure"},
        },
    )
    def ask(request: AskRequest) -> StreamingResponse:
        normalized = request.question.casefold().strip()
        if (
            normalized == "simulate provider error for revenue"
            and normalized not in failed_provider_questions
        ):
            failed_provider_questions.add(normalized)
            raise AppError(503, "provider_error", "The analysis provider did not return an answer")
        answer = repository.ask(request.question)

        def emit() -> Iterator[str]:
            yield from stream_events(answer)

        return StreamingResponse(
            emit(),
            media_type="text/event-stream",
            headers={"cache-control": "no-cache", "x-accel-buffering": "no"},
        )

    @router.get("/{answer_id}", response_model=AskAnswerEnvelope, responses=ERROR_RESPONSES)
    def answer(answer_id: str) -> AskAnswerEnvelope:
        result = repository.get_answer(answer_id)
        if not result:
            raise AppError(404, "not_found", "Analysis answer not found")
        return AskAnswerEnvelope(data=result)

    return router
