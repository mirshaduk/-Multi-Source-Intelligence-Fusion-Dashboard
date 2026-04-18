from __future__ import annotations

from statistics import mean

from .models import IntelligenceRecord, IntelligenceSummary, SourceType
from .sample_data import mongodb_sync_records, s3_sync_records, seeded_records


class IntelligenceStore:
    def __init__(self) -> None:
        self._records: list[IntelligenceRecord] = seeded_records()

    def all(self) -> list[IntelligenceRecord]:
        return sorted(self._records, key=lambda item: item.timestamp, reverse=True)

    def get(self, record_id: str) -> IntelligenceRecord | None:
        return next((item for item in self._records if item.id == record_id), None)

    def add_many(self, records: list[IntelligenceRecord]) -> list[IntelligenceRecord]:
        self._records.extend(records)
        return records

    def summary(self, records: list[IntelligenceRecord] | None = None) -> IntelligenceSummary:
        selected = records if records is not None else self._records
        by_source = {source.value: 0 for source in SourceType}
        for item in selected:
            by_source[item.source_type.value] += 1

        avg_conf = mean([item.confidence_score for item in selected]) if selected else 0.0
        with_imagery = sum(1 for item in selected if item.media_url)

        return IntelligenceSummary(
            total=len(selected),
            by_source=by_source,
            with_imagery=with_imagery,
            avg_confidence=round(avg_conf, 2),
        )

    def query(
        self,
        source_type: str | None = None,
        query: str | None = None,
        min_confidence: float = 0.0,
        max_confidence: float = 1.0,
        tag: str | None = None,
    ) -> list[IntelligenceRecord]:
        query_text = query.lower().strip() if query else None
        tag_text = tag.lower().strip() if tag else None

        filtered = []
        for item in self.all():
            if source_type and item.source_type.value != source_type:
                continue
            if not (min_confidence <= item.confidence_score <= max_confidence):
                continue
            if tag_text and tag_text not in [entry.lower() for entry in item.tags]:
                continue
            if query_text:
                haystack = " ".join(
                    [
                        item.title,
                        item.description,
                        item.source_name,
                        " ".join(item.tags),
                    ]
                ).lower()
                if query_text not in haystack:
                    continue
            filtered.append(item)

        return filtered

    def sync_mongodb(self) -> list[IntelligenceRecord]:
        records = mongodb_sync_records()
        self.add_many(records)
        return records

    def sync_s3(self) -> list[IntelligenceRecord]:
        records = s3_sync_records()
        self.add_many(records)
        return records

