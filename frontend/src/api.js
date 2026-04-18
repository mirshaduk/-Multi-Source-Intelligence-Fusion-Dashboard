const API_BASE = (import.meta.env.VITE_API_BASE || "http://127.0.0.1:8000/api").replace(/\/$/, "");

async function handleResponse(response) {
  if (!response.ok) {
    let message = "Request failed";
    try {
      const payload = await response.json();
      message = payload.detail || payload.message || message;
    } catch {
      message = response.statusText || message;
    }
    throw new Error(message);
  }
  return response.json();
}

export async function fetchIntelligence(filters = {}) {
  const params = new URLSearchParams();
  Object.entries(filters).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") {
      params.set(key, String(value));
    }
  });

  const suffix = params.toString() ? `?${params.toString()}` : "";
  const response = await fetch(`${API_BASE}/intelligence${suffix}`);
  return handleResponse(response);
}

export async function syncMongo() {
  const response = await fetch(`${API_BASE}/ingest/mongodb/sync`, { method: "POST" });
  return handleResponse(response);
}

export async function syncS3() {
  const response = await fetch(`${API_BASE}/ingest/s3/sync`, { method: "POST" });
  return handleResponse(response);
}

export async function uploadFile(file) {
  const formData = new FormData();
  formData.append("file", file);
  const response = await fetch(`${API_BASE}/ingest/upload`, {
    method: "POST",
    body: formData
  });
  return handleResponse(response);
}
