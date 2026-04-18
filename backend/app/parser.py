from __future__ import annotations

import base64
import csv
import io
import json
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

from openpyxl import load_workbook

from .models import IntelligenceRecord, SourceType


SUPPORTED_IMAGE_EXTENSIONS = {".jpg", ".jpeg"}
SUPPORTED_STRUCTURED_EXTENSIONS = {".csv", ".json", ".xlsx"}


def _parse_timestamp(value: Any) -> datetime:
    if isinstance(value, datetime):
        return value if value.tzinfo else value.replace(tzinfo=timezone.utc)

    if not value:
        return datetime.now(timezone.utc)

    text = str(value).strip()
    try:
        parsed = datetime.fromisoformat(text.replace("Z", "+00:00"))
        return parsed if parsed.tzinfo else parsed.replace(tzinfo=timezone.utc)
    except ValueError:
        return datetime.now(timezone.utc)


def _parse_tags(value: Any) -> list[str]:
    if isinstance(value, list):
        return [str(item).strip() for item in value if str(item).strip()]
    if not value:
        return []
    return [part.strip() for part in str(value).split(",") if part.strip()]


def _build_record(row: dict[str, Any], filename: str, fallback_source: SourceType) -> IntelligenceRecord:
    source_value = str(row.get("source_type") or fallback_source.value).upper()
    source_type = SourceType[source_value] if source_value in SourceType.__members__ else fallback_source

    metadata = row.get("metadata", {})
    if not isinstance(metadata, dict):
        metadata = {"note": str(metadata)}

    raw_payload = dict(row)

    return IntelligenceRecord(
        source_type=source_type,
        source_name=str(row.get("source_name") or f"Upload:{filename}"),
        title=str(row.get("title") or "Untitled Intelligence Record"),
        description=str(row.get("description") or "No description provided."),
        latitude=float(row["latitude"]),
        longitude=float(row["longitude"]),
        timestamp=_parse_timestamp(row.get("timestamp")),
        confidence_score=float(row.get("confidence_score", 0.5)),
        tags=_parse_tags(row.get("tags")),
        media_url=row.get("media_url"),
        metadata=metadata,
        raw_payload=raw_payload,
    )


def parse_upload(filename: str, content: bytes) -> list[IntelligenceRecord]:
    extension = Path(filename).suffix.lower()

    if extension in SUPPORTED_IMAGE_EXTENSIONS:
        return [
            IntelligenceRecord(
                source_type=SourceType.IMINT,
                source_name=f"Upload:{filename}",
                title=Path(filename).stem.replace("_", " ").title(),
                description="Manual imagery upload.",
                latitude=34.220,
                longitude=74.900,
                timestamp=datetime.now(timezone.utc),
                confidence_score=0.8,
                tags=["manual-upload", "imagery"],
                media_url=_image_to_data_url(extension, content),
                metadata={"filename": filename, "uploaded_as": extension},
                raw_payload={"origin": "manual_upload"},
            )
        ]

    if extension == ".json":
        payload = json.loads(content.decode("utf-8"))
        rows = payload if isinstance(payload, list) else [payload]
        return [_build_record(row, filename, SourceType.HUMINT) for row in rows]

    if extension == ".csv":
        text_stream = io.StringIO(content.decode("utf-8"))
        reader = csv.DictReader(text_stream)
        return [_build_record(row, filename, SourceType.HUMINT) for row in reader]

    if extension == ".xlsx":
        workbook = load_workbook(io.BytesIO(content), data_only=True)
        sheet = workbook.active
        rows = list(sheet.iter_rows(values_only=True))
        if not rows:
            return []
        headers = [str(cell).strip() if cell is not None else "" for cell in rows[0]]
        parsed_rows = []
        for row in rows[1:]:
            parsed_rows.append(
                {headers[index]: value for index, value in enumerate(row) if index < len(headers) and headers[index]}
            )
        return [_build_record(row, filename, SourceType.HUMINT) for row in parsed_rows]

    raise ValueError(f"Unsupported file type: {extension}")


def _image_to_data_url(extension: str, content: bytes) -> str:
    subtype = "jpeg" if extension in {".jpg", ".jpeg"} else extension.removeprefix(".")
    encoded = base64.b64encode(content).decode("ascii")
    return f"data:image/{subtype};base64,{encoded}"
