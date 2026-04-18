from __future__ import annotations

from datetime import datetime
from enum import Enum
from typing import Any
from uuid import uuid4

from pydantic import BaseModel, Field


class SourceType(str, Enum):
    OSINT = "OSINT"
    HUMINT = "HUMINT"
    IMINT = "IMINT"


class IntelligenceRecord(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid4()))
    source_type: SourceType
    source_name: str
    title: str
    description: str
    latitude: float
    longitude: float
    timestamp: datetime
    confidence_score: float = Field(ge=0.0, le=1.0)
    tags: list[str] = Field(default_factory=list)
    media_url: str | None = None
    metadata: dict[str, Any] = Field(default_factory=dict)
    raw_payload: dict[str, Any] = Field(default_factory=dict)


class IntelligenceSummary(BaseModel):
    total: int
    by_source: dict[str, int]
    with_imagery: int
    avg_confidence: float


class IntelligenceFilter(BaseModel):
    source_type: SourceType | None = None
    query: str | None = None
    min_confidence: float = Field(default=0.0, ge=0.0, le=1.0)
    max_confidence: float = Field(default=1.0, ge=0.0, le=1.0)
    tag: str | None = None

