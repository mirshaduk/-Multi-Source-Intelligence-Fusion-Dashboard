from __future__ import annotations

from datetime import datetime, timedelta, timezone

from .models import IntelligenceRecord, SourceType


def seeded_records() -> list[IntelligenceRecord]:
    now = datetime.now(timezone.utc)
    return [
        IntelligenceRecord(
            source_type=SourceType.OSINT,
            source_name="MongoDB Feed",
            title="Border crossing chatter",
            description="Open-source monitoring flagged unusual nighttime logistics movement near a remote crossing corridor.",
            latitude=34.212,
            longitude=74.891,
            timestamp=now - timedelta(hours=3),
            confidence_score=0.78,
            tags=["movement", "border", "logistics"],
            metadata={"collection": "social_signals", "priority": "medium"},
            raw_payload={"origin": "mongodb", "sentiment": "concern"},
        ),
        IntelligenceRecord(
            source_type=SourceType.HUMINT,
            source_name="Field Upload",
            title="Observer report from ridge sector",
            description="Field observer noted temporary encampment and intermittent vehicle lights after 2100 local time.",
            latitude=34.255,
            longitude=74.935,
            timestamp=now - timedelta(hours=2, minutes=20),
            confidence_score=0.73,
            tags=["encampment", "field-report"],
            metadata={"reported_by": "team-alpha", "format": "csv"},
            raw_payload={"origin": "manual_upload", "sheet": "reports"},
        ),
        IntelligenceRecord(
            source_type=SourceType.IMINT,
            source_name="S3 Imagery",
            title="Thermal highlight near supply track",
            description="Imagery review suggests two stationary heat signatures adjacent to a dirt track junction.",
            latitude=34.185,
            longitude=74.962,
            timestamp=now - timedelta(hours=1, minutes=10),
            confidence_score=0.88,
            tags=["thermal", "imagery", "junction"],
            media_url="data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='320' height='180'><rect width='320' height='180' fill='%230f172a'/><circle cx='118' cy='92' r='26' fill='%23f97316'/><circle cx='198' cy='98' r='18' fill='%23fde047'/><text x='20' y='28' fill='white' font-size='18'>IMINT Preview</text></svg>",
            metadata={"bucket": "imint-demo", "resolution": "0.5m"},
            raw_payload={"origin": "s3", "file": "thermal-junction-01.jpg"},
        ),
        IntelligenceRecord(
            source_type=SourceType.OSINT,
            source_name="S3 Document Feed",
            title="Local procurement notice",
            description="Public procurement notice references temporary fuel and ration supply movement into the valley sector.",
            latitude=34.301,
            longitude=74.842,
            timestamp=now - timedelta(days=1, hours=1),
            confidence_score=0.66,
            tags=["procurement", "sustainment"],
            metadata={"bucket": "osint-docs", "document_type": "notice"},
            raw_payload={"origin": "s3", "classification": "open"},
        ),
        IntelligenceRecord(
            source_type=SourceType.HUMINT,
            source_name="JSON Debrief",
            title="Village contact assessment",
            description="Local source reports increased foot traffic on the western trail and temporary radio silence in the area.",
            latitude=34.138,
            longitude=74.878,
            timestamp=now - timedelta(hours=6, minutes=40),
            confidence_score=0.81,
            tags=["trail", "village", "radio-silence"],
            metadata={"reported_by": "asset-k2", "format": "json"},
            raw_payload={"origin": "manual_upload", "trust_band": "B2"},
        ),
        IntelligenceRecord(
            source_type=SourceType.IMINT,
            source_name="Manual Image Upload",
            title="Vehicle silhouettes at dry river bed",
            description="Manual imagery upload indicates possible light utility vehicles staged near a dry river bed.",
            latitude=34.227,
            longitude=74.817,
            timestamp=now - timedelta(minutes=35),
            confidence_score=0.91,
            tags=["vehicles", "river-bed", "staging"],
            media_url="data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='320' height='180'><defs><linearGradient id='g' x1='0' x2='1'><stop offset='0%' stop-color='%236b7280'/><stop offset='100%' stop-color='%231f2937'/></linearGradient></defs><rect width='320' height='180' fill='url(%23g)'/><rect x='30' y='120' width='260' height='18' fill='%23a16207'/><rect x='80' y='96' width='44' height='18' fill='%23111827'/><rect x='172' y='100' width='50' height='18' fill='%23111827'/><text x='18' y='28' fill='white' font-size='18'>Field Image</text></svg>",
            metadata={"uploader": "analyst-02", "format": "jpg"},
            raw_payload={"origin": "manual_upload", "file": "riverbed.jpg"},
        ),
    ]


def mongodb_sync_records() -> list[IntelligenceRecord]:
    now = datetime.now(timezone.utc)
    return [
        IntelligenceRecord(
            source_type=SourceType.OSINT,
            source_name="MongoDB Feed",
            title="Forum post aggregation spike",
            description="Discussion volumes rose sharply across monitored regional forums within the last hour.",
            latitude=34.268,
            longitude=74.906,
            timestamp=now - timedelta(minutes=52),
            confidence_score=0.69,
            tags=["forums", "spike", "monitoring"],
            metadata={"collection": "forum_watch", "batch": "sync-demo"},
            raw_payload={"origin": "mongodb"},
        )
    ]


def s3_sync_records() -> list[IntelligenceRecord]:
    now = datetime.now(timezone.utc)
    return [
        IntelligenceRecord(
            source_type=SourceType.IMINT,
            source_name="S3 Imagery",
            title="Fresh object detected near checkpoint",
            description="A newly uploaded image was associated with a checkpoint-adjacent object not present in the prior pass.",
            latitude=34.193,
            longitude=74.844,
            timestamp=now - timedelta(minutes=18),
            confidence_score=0.86,
            tags=["checkpoint", "change-detection", "imagery"],
            media_url="data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='320' height='180'><rect width='320' height='180' fill='%231e293b'/><circle cx='156' cy='90' r='40' fill='%23ef4444'/><text x='18' y='30' fill='white' font-size='18'>S3 Sync Preview</text></svg>",
            metadata={"bucket": "incoming-imagery", "pipeline": "demo-sync"},
            raw_payload={"origin": "s3"},
        )
    ]
