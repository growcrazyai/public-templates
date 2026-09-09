from datetime import datetime
from typing import Literal

from pydantic import Field

from src.envelope import ApiModel


class AskRequest(ApiModel):
    question: str = Field(min_length=3, max_length=240)


class GroundingCitation(ApiModel):
    glossary_id: str
    term: str
    definition: str
    measure: str
    similarity: float = Field(ge=0, le=1)


class AnswerPoint(ApiModel):
    label: str
    value: float
    note: str | None = None


class AskAnswer(ApiModel):
    id: str
    question: str
    status: Literal["complete", "unanswerable"]
    narrative: str
    query_text: str
    chart_type: Literal["bar", "line", "metric", "none"]
    data: list[AnswerPoint]
    citations: list[GroundingCitation]
    created_at: datetime


class AskAnswerEnvelope(ApiModel):
    data: AskAnswer
