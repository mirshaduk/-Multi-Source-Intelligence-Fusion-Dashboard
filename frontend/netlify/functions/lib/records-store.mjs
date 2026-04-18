import { getStore } from "@netlify/blobs";

import { mongodbSyncRecords, seededRecords, s3SyncRecords } from "./sample-data.mjs";


const RECORDS_KEY = "records";
const LOCAL_RECORDS_KEY = "__fusion_dashboard_records__";


function sortByTimestamp(records) {
  return [...records].sort((left, right) => new Date(right.timestamp).getTime() - new Date(left.timestamp).getTime());
}


function summarize(records) {
  const bySource = { OSINT: 0, HUMINT: 0, IMINT: 0 };

  for (const record of records) {
    bySource[record.source_type] = (bySource[record.source_type] || 0) + 1;
  }

  const withImagery = records.filter((record) => Boolean(record.media_url)).length;
  const avgConfidence = records.length
    ? Number((records.reduce((sum, record) => sum + Number(record.confidence_score || 0), 0) / records.length).toFixed(2))
    : 0;

  return {
    total: records.length,
    by_source: bySource,
    with_imagery: withImagery,
    avg_confidence: avgConfidence
  };
}


async function getStoreEntry() {
  try {
    const store = getStore({ name: "fusion-dashboard-records", consistency: "strong" });
    const entry = await store.getWithMetadata(RECORDS_KEY, { type: "json" });
    return { mode: "blobs", store, entry };
  } catch {
    return {
      mode: "memory",
      store: null,
      entry: globalThis[LOCAL_RECORDS_KEY]
        ? { data: globalThis[LOCAL_RECORDS_KEY], etag: "local-memory" }
        : null
    };
  }
}


async function ensureSeededRecords() {
  const { mode, store, entry } = await getStoreEntry();
  if (entry?.data) {
    return entry.data;
  }

  const seed = seededRecords();

  if (mode === "blobs") {
    await store.setJSON(RECORDS_KEY, seed, { onlyIfNew: true });
    const current = await store.get(RECORDS_KEY, { type: "json" });
    return current || seed;
  }

  globalThis[LOCAL_RECORDS_KEY] = seed;
  return seed;
}


async function mutateRecords(mutator, maxAttempts = 4) {
  for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
    const { mode, store, entry: current } = await getStoreEntry();
    if (!current?.data) {
      await ensureSeededRecords();
      continue;
    }

    const nextRecords = mutator(current.data);

    if (mode === "memory") {
      globalThis[LOCAL_RECORDS_KEY] = nextRecords;
      return nextRecords;
    }

    const result = await store.setJSON(RECORDS_KEY, nextRecords, { onlyIfMatch: current.etag });
    if (result.modified) {
      return nextRecords;
    }
  }

  throw new Error("Could not persist records after multiple attempts.");
}


export async function listRecords() {
  return sortByTimestamp(await ensureSeededRecords());
}


export async function getRecordById(id) {
  const records = await listRecords();
  return records.find((record) => record.id === id) || null;
}


export async function filterRecords({ sourceType, query, minConfidence = 0, maxConfidence = 1, tag }) {
  const records = await listRecords();
  const queryText = query?.trim().toLowerCase();
  const tagText = tag?.trim().toLowerCase();

  const items = records.filter((record) => {
    if (sourceType && record.source_type !== sourceType) {
      return false;
    }

    const confidence = Number(record.confidence_score || 0);
    if (confidence < minConfidence || confidence > maxConfidence) {
      return false;
    }

    if (tagText) {
      const tags = Array.isArray(record.tags) ? record.tags.map((value) => String(value).toLowerCase()) : [];
      if (!tags.includes(tagText)) {
        return false;
      }
    }

    if (queryText) {
      const haystack = [
        record.title,
        record.description,
        record.source_name,
        ...(Array.isArray(record.tags) ? record.tags : [])
      ]
        .join(" ")
        .toLowerCase();

      if (!haystack.includes(queryText)) {
        return false;
      }
    }

    return true;
  });

  return {
    items,
    summary: summarize(items)
  };
}


export async function addRecords(newRecords) {
  const updated = await mutateRecords((currentRecords) => sortByTimestamp([...newRecords, ...currentRecords]));
  return {
    items: newRecords,
    summary: summarize(updated)
  };
}


export async function syncMongoRecords() {
  return addRecords(mongodbSyncRecords());
}


export async function syncS3Records() {
  return addRecords(s3SyncRecords());
}
