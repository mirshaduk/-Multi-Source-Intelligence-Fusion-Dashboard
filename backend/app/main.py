from __future__ import annotations

from fastapi import FastAPI, File, HTTPException, Query, UploadFile
from fastapi.middleware.cors import CORSMiddleware

from .parser import parse_upload
from .store import IntelligenceStore


app = FastAPI(title="Multi-Source Intelligence Fusion Dashboard API", version="0.1.0")
store = IntelligenceStore()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://127.0.0.1:5173", "http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/api/health")
def health() -> dict[str, str]:
    return {"status": "ok"}


@app.get("/api/intelligence")
def list_intelligence(
    source_type: str | None = Query(default=None),
    query: str | None = Query(default=None),
    min_confidence: float = Query(default=0.0, ge=0.0, le=1.0),
    max_confidence: float = Query(default=1.0, ge=0.0, le=1.0),
    tag: str | None = Query(default=None),
) -> dict[str, object]:
    items = store.query(
        source_type=source_type,
        query=query,
        min_confidence=min_confidence,
        max_confidence=max_confidence,
        tag=tag,
    )
    return {"items": items, "summary": store.summary(items)}


@app.get("/api/intelligence/{record_id}")
def get_intelligence(record_id: str) -> dict[str, object]:
    record = store.get(record_id)
    if not record:
        raise HTTPException(status_code=404, detail="Record not found")
    return {"item": record}


@app.post("/api/ingest/upload")
async def ingest_upload(file: UploadFile = File(...)) -> dict[str, object]:
    content = await file.read()
    if not content:
        raise HTTPException(status_code=400, detail="Uploaded file is empty")

    try:
        records = parse_upload(file.filename or "upload.bin", content)
    except Exception as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc

    store.add_many(records)
    return {
        "message": f"Ingested {len(records)} record(s) from {file.filename}",
        "items": records,
        "summary": store.summary(),
    }


@app.post("/api/ingest/mongodb/sync")
def sync_mongodb() -> dict[str, object]:
    records = store.sync_mongodb()
    return {
        "message": f"Synced {len(records)} record(s) from MongoDB demo feed",
        "items": records,
        "summary": store.summary(),
    }


@app.post("/api/ingest/s3/sync")
def sync_s3() -> dict[str, object]:
    records = store.sync_s3()
    return {
        "message": f"Synced {len(records)} record(s) from S3 demo feed",
        "items": records,
        "summary": store.summary(),
    }
