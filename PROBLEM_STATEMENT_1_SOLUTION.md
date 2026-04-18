# Problem Statement 1 Solution

## Title
Multi-Source Intelligence Fusion Dashboard

## 1. Problem Understanding
The goal is to build a web-based dashboard that fuses three intelligence streams into one operational view:

- `OSINT`: data coming from MongoDB and AWS S3
- `HUMINT`: analyst or field uploads in CSV, Excel, or JSON
- `IMINT`: satellite or field imagery in JPG/JPEG format

The dashboard should place all intelligence on a fixed terrain map, show each item as a geospatial marker, and allow analysts to inspect attached imagery or metadata through hover-driven pop-ups without leaving the map.

## 2. Proposed Solution
Build a modular full-stack application with:

- A `React` frontend for the map and analyst workflow
- A `FastAPI` backend for ingestion, normalization, and serving fused data
- `PostgreSQL + PostGIS` as the unified intelligence store
- `MongoDB connector` for OSINT retrieval
- `AWS S3 connector` for OSINT documents and IMINT asset storage
- A background worker for ingestion, parsing, and image processing

This design centralizes fragmented data into one normalized geospatial model, making all sources queryable through a single API.

## 3. High-Level Architecture
```mermaid
flowchart LR
    A["MongoDB (OSINT)"] --> D["Ingestion Service"]
    B["AWS S3 (OSINT / IMINT)"] --> D
    C["Manual Uploads (CSV / Excel / JSON / JPG)"] --> D
    D --> E["Normalization + Validation Layer"]
    E --> F["PostgreSQL / PostGIS"]
    F --> G["FastAPI"]
    G --> H["React Dashboard"]
    H --> I["Mapbox / Leaflet Map"]
    H --> J["Hover Popups / Metadata Preview"]
```

## 4. Core Functional Modules

### 4.1 Data Ingestion Layer
The ingestion layer supports four entry paths:

- `MongoDB fetcher`
  - Pulls OSINT records on a schedule or on demand
  - Maps source fields to the internal schema
- `S3 fetcher`
  - Reads OSINT files, reports, or image objects from configured buckets
  - Stores bucket key references and pre-signed preview URLs when needed
- `Manual upload service`
  - Accepts CSV, Excel, JSON, JPG, and JPEG through drag-and-drop
  - Parses files and pushes records into the normalization pipeline
- `Image ingest pipeline`
  - Extracts EXIF metadata when present
  - Compresses thumbnails for faster hover previews

### 4.2 Normalization Layer
All incoming records should be transformed into a common structure:

- `source_type`: OSINT, HUMINT, IMINT
- `title`
- `description`
- `latitude`
- `longitude`
- `timestamp`
- `confidence_score`
- `tags`
- `media_url`
- `raw_payload`

This layer also:

- rejects malformed coordinates
- standardizes date formats
- creates source provenance metadata
- assigns record IDs
- flags missing or suspicious values for analyst review

### 4.3 Geospatial Storage
Use `PostgreSQL + PostGIS` because it supports:

- efficient latitude/longitude queries
- spatial indexing
- proximity search
- clustering support
- future geofencing and heatmaps

Each intelligence record is stored once in a common table and linked to optional attachments and source-specific metadata.

### 4.4 Fusion API
The backend exposes APIs for:

- ingestion
- querying intelligence by bounding box, source, and date range
- fetching popup content
- filtering by confidence and tag
- retrieving imagery thumbnails and full-resolution previews

### 4.5 Frontend Dashboard
The analyst-facing UI contains:

- a terrain map as the main canvas
- source filters for OSINT, HUMINT, and IMINT
- date and tag filters
- marker clustering at wider zoom levels
- hover popups showing image thumbnail and key metadata
- click actions for expanded side-panel inspection

## 5. Recommended Tech Stack

### Frontend
- `React`
- `TypeScript`
- `Mapbox GL JS` or `Leaflet`
- `Tailwind CSS` or `Material UI`

### Backend
- `FastAPI`
- `SQLAlchemy`
- `Celery` or `RQ` for background jobs

### Database and Storage
- `PostgreSQL + PostGIS`
- `MongoDB` connector
- `AWS S3`

### Parsing and Processing
- `pandas` for CSV and Excel parsing
- `Pydantic` for validation
- `Pillow` for image thumbnails

## 6. Data Model

### Main intelligence table
```sql
CREATE TABLE intelligence_reports (
    id UUID PRIMARY KEY,
    source_type VARCHAR(20) NOT NULL,
    source_name VARCHAR(100),
    title TEXT,
    description TEXT,
    occurred_at TIMESTAMP,
    confidence_score NUMERIC(4,2),
    latitude DOUBLE PRECISION NOT NULL,
    longitude DOUBLE PRECISION NOT NULL,
    location GEOGRAPHY(POINT, 4326),
    media_url TEXT,
    thumbnail_url TEXT,
    tags JSONB,
    raw_payload JSONB,
    created_at TIMESTAMP DEFAULT NOW()
);
```

### Why this works
- `location` enables spatial queries
- `raw_payload` preserves original source data
- `thumbnail_url` supports fast hover previews
- `source_type` allows quick filtering by intelligence stream

## 7. API Design

### Ingestion endpoints
```http
POST /api/ingest/upload
POST /api/ingest/mongodb/sync
POST /api/ingest/s3/sync
```

### Query endpoints
```http
GET /api/intelligence
GET /api/intelligence/{id}
GET /api/intelligence/map?bbox=minLng,minLat,maxLng,maxLat
```

### Example query parameters
- `source_type=osint`
- `start_date=2026-01-01`
- `end_date=2026-01-31`
- `confidence_gte=0.70`
- `has_image=true`

## 8. UI and Interaction Design

### Main map behavior
- plot every intelligence item as a marker
- color markers by source type
- cluster markers when zoomed out
- reveal popup on hover
- open detailed side panel on click

### Hover popup contents
- source type
- title
- timestamp
- confidence score
- thumbnail image if available
- short metadata preview

### Suggested color coding
- `OSINT`: blue
- `HUMINT`: amber
- `IMINT`: red

This gives immediate visual separation while preserving one unified operational picture.

## 9. End-to-End Workflow
1. The system ingests records from MongoDB and S3 on a schedule.
2. Analysts manually upload field reports and imagery through the UI.
3. The normalization layer validates, geocodes if needed, and stores records in PostGIS.
4. The frontend requests only records inside the active map bounds.
5. The map displays interactive markers.
6. Hovering over a marker shows the image and metadata without leaving the map.

## 10. Key Non-Functional Requirements

### Performance
- spatial indexing for fast map loading
- marker clustering to reduce DOM load
- image thumbnails instead of full images in hover cards

### Security
- role-based access control
- audit logging for ingestion and analyst views
- signed URLs for protected media
- encrypted storage for sensitive metadata

### Reliability
- retry logic for MongoDB and S3 sync jobs
- schema validation on every ingest path
- dead-letter handling for corrupt uploads

## 11. MVP Delivery Plan

### Phase 1
- set up backend and unified schema
- enable CSV/JSON/JPG upload
- render markers on the terrain map
- show hover popup with metadata

### Phase 2
- add MongoDB and S3 connectors
- add thumbnail generation
- add filters and clustering

### Phase 3
- add authentication and audit logs
- add geospatial analytics and search
- add alerting and data quality review workflows

## 12. Why This Is a Strong Hiring Solution
This approach directly answers every requirement in the problem statement:

- `Automates OSINT retrieval` through MongoDB and S3 connectors
- `Supports manual ingestion` through drag-and-drop CSV, Excel, JSON, and image upload
- `Places all records on one terrain map` using PostGIS-backed coordinates
- `Improves analyst speed` with hover-based imagery and metadata previews

It is also realistic to implement incrementally, which makes it a good engineering proposal for a hiring task.

## 13. Short Submission Summary
I propose a centralized intelligence fusion platform built with a React map frontend, FastAPI backend, and PostGIS unified datastore. The system ingests OSINT from MongoDB and S3, accepts HUMINT and IMINT through manual uploads, normalizes all inputs into a shared geospatial schema, and displays them as interactive markers on a high-fidelity terrain map. Analysts can inspect imagery and metadata through hover popups, reducing context switching and improving situational awareness.
