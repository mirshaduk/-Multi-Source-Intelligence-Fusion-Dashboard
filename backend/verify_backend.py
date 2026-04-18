from __future__ import annotations

import json
import sys
from pathlib import Path


ROOT = Path(__file__).resolve().parent
VENDOR = ROOT / ".vendor"

if VENDOR.exists():
    sys.path.insert(0, str(VENDOR))

sys.path.insert(0, str(ROOT))

from app.main import store  # noqa: E402


if __name__ == "__main__":
    payload = {
        "health": "ok",
        "records": len(store.all()),
        "summary": store.summary().model_dump(),
    }
    print(json.dumps(payload, indent=2))
