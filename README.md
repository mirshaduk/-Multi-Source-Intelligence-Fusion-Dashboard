# Multi-Source Intelligence Fusion Dashboard

An MVP intelligence dashboard that fuses `OSINT`, `HUMINT`, and `IMINT` into one geospatial web interface.

## What This Build Includes

- `backend/`: FastAPI service with ingestion and query endpoints
- `frontend/`: React dashboard with a terrain-style map canvas
- `sample data`: seeded intelligence reports across all three source types
- `manual upload flow`: CSV, JSON, Excel, and JPG/JPEG support
- `sync simulation endpoints`: sample MongoDB and S3 imports for demo purposes

## Project Structure

```text
backend/
  app/
    main.py
    models.py
    parser.py
    sample_data.py
    store.py
  requirements.txt

frontend/
  index.html
  package.json
  vite.config.js
  src/
    main.jsx
    App.jsx
    api.js
    styles.css
```

## Backend Setup

Two backend modes are available in this repository:

- `Netlify serverless backend`: the production deployment target, implemented in `frontend/netlify/functions`
- `Legacy FastAPI backend`: the original local prototype in `backend/`

### Netlify-Compatible Serverless Backend

Netlify currently supports Functions built with JavaScript, TypeScript, and Go. This repository now uses JavaScript Netlify Functions plus Netlify Blobs for persisted dashboard records in deployed environments.

Key serverless files:

- `frontend/netlify/functions/health.mjs`
- `frontend/netlify/functions/intelligence.mjs`
- `frontend/netlify/functions/intelligence-id.mjs`
- `frontend/netlify/functions/ingest-upload.mjs`
- `frontend/netlify/functions/ingest-mongodb-sync.mjs`
- `frontend/netlify/functions/ingest-s3-sync.mjs`

The deployed frontend should call the same-site API path:

```text
/api
```

For Netlify local development, use `netlify dev` so the frontend and functions run together.

### Legacy FastAPI Backend

```powershell
cd "C:\Users\MIRSHAD\Documents\Multi-Source Intelligence Fusion Dashboard\backend"
python -m pip install -r requirements.txt --target .vendor
python run_server.py
```

## Frontend Setup

```powershell
cd "C:\Users\MIRSHAD\Documents\Multi-Source Intelligence Fusion Dashboard\frontend"
npm install
npm run dev
```

The frontend expects the backend at `http://127.0.0.1:8000`.

By default, the frontend now targets same-site `/api` routes so it works with Netlify Functions.

For standalone local frontend development against the legacy FastAPI service, set `VITE_API_BASE` to the backend API URL.

Example:

```text
VITE_API_BASE=https://your-backend-host/api
```

## Sample Ingestion Files

- [humint_reports.csv](C:/Users/MIRSHAD/Documents/Multi-Source%20Intelligence%20Fusion%20Dashboard/samples/humint_reports.csv)
- [osint_feed.json](C:/Users/MIRSHAD/Documents/Multi-Source%20Intelligence%20Fusion%20Dashboard/samples/osint_feed.json)

## API Endpoints

- `GET /api/health`
- `GET /api/intelligence`
- `GET /api/intelligence/{id}`
- `POST /api/ingest/upload`
- `POST /api/ingest/mongodb/sync`
- `POST /api/ingest/s3/sync`

## Netlify Deployment Notes

- The root [netlify.toml](C:/Users/MIRSHAD/Documents/Multi-Source%20Intelligence%20Fusion%20Dashboard/netlify.toml) sets the site base to `frontend` and publish directory to `dist`.
- Because the base directory is `frontend`, Netlify will pick up functions from `frontend/netlify/functions`.
- Data written by the serverless backend is stored in Netlify Blobs, which is better suited to this prototype than in-memory state on stateless functions.

## MVP Notes

- The map is a custom SVG operational terrain view with latitude/longitude projection.
- `MongoDB` and `S3` sync are implemented as realistic demo ingestion routes using seeded data.
- Uploaded images are stored as base64 data URLs for demo speed.
- Netlify deploys now persist records in Netlify Blobs, while the legacy FastAPI backend remains an optional local prototype.

## Next Up

- replace in-memory storage with `PostgreSQL + PostGIS`
- wire real MongoDB and S3 connectors
- add authentication and analyst audit trails
- add clustering and time-slider analytics
