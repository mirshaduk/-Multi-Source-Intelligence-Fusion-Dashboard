import { useEffect, useMemo, useRef, useState } from "react";
import { fetchIntelligence, syncMongo, syncS3, uploadFile } from "./api";

const SOURCE_COLORS = {
  OSINT: "#5eead4",
  HUMINT: "#f59e0b",
  IMINT: "#fb7185"
};

const MAP_BOUNDS = {
  minLat: 34.08,
  maxLat: 34.34,
  minLng: 74.78,
  maxLng: 74.99
};

function projectPoint(latitude, longitude, width, height) {
  const xRatio = (longitude - MAP_BOUNDS.minLng) / (MAP_BOUNDS.maxLng - MAP_BOUNDS.minLng);
  const yRatio = 1 - (latitude - MAP_BOUNDS.minLat) / (MAP_BOUNDS.maxLat - MAP_BOUNDS.minLat);
  return {
    x: Math.max(24, Math.min(width - 24, xRatio * width)),
    y: Math.max(24, Math.min(height - 24, yRatio * height))
  };
}

function formatTime(value) {
  return new Date(value).toLocaleString();
}

function StatCard({ label, value, tone }) {
  return (
    <div className={`stat-card tone-${tone}`}>
      <div className="stat-label">{label}</div>
      <div className="stat-value">{value}</div>
    </div>
  );
}

function TerrainMap({ items, activeId, onSelect }) {
  const [hovered, setHovered] = useState(null);
  const width = 920;
  const height = 520;

  return (
    <div className="map-shell">
      <svg viewBox={`0 0 ${width} ${height}`} className="map-svg" role="img" aria-label="Operational terrain map">
        <defs>
          <linearGradient id="terrainBg" x1="0" x2="1" y1="0" y2="1">
            <stop offset="0%" stopColor="#18352e" />
            <stop offset="50%" stopColor="#294538" />
            <stop offset="100%" stopColor="#9a6f43" />
          </linearGradient>
          <pattern id="grid" width="46" height="46" patternUnits="userSpaceOnUse">
            <path d="M 46 0 L 0 0 0 46" fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="1" />
          </pattern>
        </defs>

        <rect x="0" y="0" width={width} height={height} rx="28" fill="url(#terrainBg)" />
        <rect x="0" y="0" width={width} height={height} rx="28" fill="url(#grid)" />
        <path d="M40 364 C155 302 228 312 315 252 S520 154 700 188 830 265 880 238" fill="none" stroke="rgba(191,219,254,0.55)" strokeWidth="7" strokeLinecap="round" />
        <path d="M92 134 C242 98 360 148 498 112 640 75 764 101 886 74" fill="none" stroke="rgba(255,255,255,0.12)" strokeWidth="18" strokeLinecap="round" />
        <path d="M122 442 C260 380 371 420 524 374 674 328 760 356 880 316" fill="none" stroke="rgba(17,24,39,0.26)" strokeWidth="44" strokeLinecap="round" />

        {items.map((item) => {
          const point = projectPoint(item.latitude, item.longitude, width, height);
          const isActive = activeId === item.id;
          return (
            <g
              key={item.id}
              transform={`translate(${point.x}, ${point.y})`}
              onMouseEnter={() => setHovered(item)}
              onMouseLeave={() => setHovered(null)}
              onClick={() => onSelect(item)}
              className="marker-group"
            >
              <circle r={isActive ? 16 : 13} fill="rgba(15,23,42,0.45)" />
              <circle r={isActive ? 10 : 8} fill={SOURCE_COLORS[item.source_type]} />
              <circle r={isActive ? 24 : 20} fill="transparent" stroke={SOURCE_COLORS[item.source_type]} strokeWidth="1.5" opacity="0.45" />
            </g>
          );
        })}
      </svg>

      {hovered ? (
        <div className="map-hover-card">
          <div className="hover-card-header">
            <span className={`badge badge-${hovered.source_type.toLowerCase()}`}>{hovered.source_type}</span>
            <span>{hovered.confidence_score.toFixed(2)}</span>
          </div>
          <h3>{hovered.title}</h3>
          <p>{hovered.description}</p>
          {hovered.media_url ? <img src={hovered.media_url} alt={hovered.title} className="hover-preview" /> : null}
        </div>
      ) : null}
    </div>
  );
}

function App() {
  const [items, setItems] = useState([]);
  const [summary, setSummary] = useState(null);
  const [selected, setSelected] = useState(null);
  const [message, setMessage] = useState("Live intelligence feed ready.");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [filters, setFilters] = useState({
    source_type: "",
    query: "",
    min_confidence: "0.0",
    tag: ""
  });
  const fileInputRef = useRef(null);

  async function loadData(activeFilters = filters) {
    setLoading(true);
    try {
      const payload = await fetchIntelligence(activeFilters);
      setItems(payload.items);
      setSummary(payload.summary);
      setSelected((current) => payload.items.find((item) => item.id === current?.id) || payload.items[0] || null);
    } catch (error) {
      setMessage(error.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const topTags = useMemo(() => {
    const counts = new Map();
    items.forEach((item) => {
      item.tags.forEach((tag) => {
        counts.set(tag, (counts.get(tag) || 0) + 1);
      });
    });
    return [...counts.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6)
      .map(([tag]) => tag);
  }, [items]);

  async function runSync(action) {
    setSubmitting(true);
    try {
      const payload = action === "mongo" ? await syncMongo() : await syncS3();
      setMessage(payload.message);
      await loadData();
    } catch (error) {
      setMessage(error.message);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleUpload(event) {
    const file = event.target.files?.[0];
    if (!file) {
      return;
    }
    setSubmitting(true);
    try {
      const payload = await uploadFile(file);
      setMessage(payload.message);
      await loadData();
    } catch (error) {
      setMessage(error.message);
    } finally {
      setSubmitting(false);
      event.target.value = "";
    }
  }

  function updateFilters(next) {
    const merged = { ...filters, ...next };
    setFilters(merged);
    loadData(merged);
  }

  return (
    <div className="app-shell">
      <aside className="left-panel">
        <div className="brand-block">
          <div className="eyebrow">Strategic Fusion Dashboard</div>
          <h1>Multi-Source Intelligence Fusion</h1>
          <p>
            Unified operational picture across OSINT, HUMINT, and IMINT with rapid hover review,
            ingest actions, and geospatial marker correlation.
          </p>
        </div>

        <div className="panel-block">
          <h2>Ingestion</h2>
          <div className="action-grid">
            <button onClick={() => runSync("mongo")} disabled={submitting}>
              Sync MongoDB
            </button>
            <button onClick={() => runSync("s3")} disabled={submitting}>
              Sync S3
            </button>
            <button onClick={() => fileInputRef.current?.click()} disabled={submitting}>
              Upload File
            </button>
            <input
              ref={fileInputRef}
              type="file"
              hidden
              accept=".csv,.json,.xlsx,.jpg,.jpeg"
              onChange={handleUpload}
            />
          </div>
          <p className="status-line">{submitting ? "Processing ingest..." : message}</p>
        </div>

        <div className="panel-block">
          <h2>Filters</h2>
          <label>
            Source
            <select value={filters.source_type} onChange={(event) => updateFilters({ source_type: event.target.value })}>
              <option value="">All sources</option>
              <option value="OSINT">OSINT</option>
              <option value="HUMINT">HUMINT</option>
              <option value="IMINT">IMINT</option>
            </select>
          </label>
          <label>
            Search
            <input
              value={filters.query}
              placeholder="movement, village, imagery..."
              onChange={(event) => updateFilters({ query: event.target.value })}
            />
          </label>
          <label>
            Minimum Confidence
            <input
              type="range"
              min="0"
              max="1"
              step="0.05"
              value={filters.min_confidence}
              onChange={(event) => updateFilters({ min_confidence: event.target.value })}
            />
            <span className="range-value">{Number(filters.min_confidence).toFixed(2)}</span>
          </label>
          <label>
            Tag
            <input value={filters.tag} placeholder="thermal, logistics..." onChange={(event) => updateFilters({ tag: event.target.value })} />
          </label>
        </div>

        <div className="panel-block">
          <h2>Active Tags</h2>
          <div className="tag-wrap">
            {topTags.length ? (
              topTags.map((tag) => (
                <button key={tag} className="tag-chip" onClick={() => updateFilters({ tag })}>
                  {tag}
                </button>
              ))
            ) : (
              <span className="empty-note">Tags appear as records load.</span>
            )}
          </div>
        </div>
      </aside>

      <main className="main-panel">
        <section className="top-strip">
          <StatCard label="Records" value={summary?.total ?? "--"} tone="neutral" />
          <StatCard label="OSINT" value={summary?.by_source?.OSINT ?? "--"} tone="osint" />
          <StatCard label="HUMINT" value={summary?.by_source?.HUMINT ?? "--"} tone="humint" />
          <StatCard label="IMINT" value={summary?.by_source?.IMINT ?? "--"} tone="imint" />
          <StatCard label="With Imagery" value={summary?.with_imagery ?? "--"} tone="neutral" />
          <StatCard label="Avg Confidence" value={summary?.avg_confidence ?? "--"} tone="neutral" />
        </section>

        <section className="map-panel">
          <div className="section-header">
            <div>
              <div className="eyebrow">Operational Picture</div>
              <h2>Terrain-Aligned Marker Canvas</h2>
            </div>
            <div className="legend">
              <span><i style={{ background: SOURCE_COLORS.OSINT }} />OSINT</span>
              <span><i style={{ background: SOURCE_COLORS.HUMINT }} />HUMINT</span>
              <span><i style={{ background: SOURCE_COLORS.IMINT }} />IMINT</span>
            </div>
          </div>

          {loading ? <div className="loading-panel">Loading intelligence feed...</div> : <TerrainMap items={items} activeId={selected?.id} onSelect={setSelected} />}
        </section>

        <section className="bottom-grid">
          <div className="detail-panel">
            <div className="section-header">
              <div>
                <div className="eyebrow">Selected Record</div>
                <h2>{selected?.title ?? "No record selected"}</h2>
              </div>
              {selected ? <span className={`badge badge-${selected.source_type.toLowerCase()}`}>{selected.source_type}</span> : null}
            </div>

            {selected ? (
              <>
                <p className="detail-description">{selected.description}</p>
                <div className="detail-meta">
                  <span>Source: {selected.source_name}</span>
                  <span>Time: {formatTime(selected.timestamp)}</span>
                  <span>Lat/Lng: {selected.latitude.toFixed(3)}, {selected.longitude.toFixed(3)}</span>
                  <span>Confidence: {selected.confidence_score.toFixed(2)}</span>
                </div>
                <div className="tag-wrap">
                  {selected.tags.map((tag) => (
                    <span key={tag} className="tag-chip static-chip">
                      {tag}
                    </span>
                  ))}
                </div>
                <pre className="metadata-box">{JSON.stringify(selected.metadata, null, 2)}</pre>
                {selected.media_url ? <img src={selected.media_url} alt={selected.title} className="detail-image" /> : <div className="empty-media">No imagery attached to this record.</div>}
              </>
            ) : (
              <div className="empty-media">Choose a marker or list item to inspect metadata.</div>
            )}
          </div>

          <div className="feed-panel">
            <div className="section-header">
              <div>
                <div className="eyebrow">Live Feed</div>
                <h2>Recent Intelligence</h2>
              </div>
            </div>

            <div className="feed-list">
              {items.map((item) => (
                <button key={item.id} className={`feed-item ${selected?.id === item.id ? "active" : ""}`} onClick={() => setSelected(item)}>
                  <div className="feed-item-top">
                    <span className={`badge badge-${item.source_type.toLowerCase()}`}>{item.source_type}</span>
                    <span>{formatTime(item.timestamp)}</span>
                  </div>
                  <strong>{item.title}</strong>
                  <p>{item.description}</p>
                </button>
              ))}
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}

export default App;
