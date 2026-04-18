import { randomUUID } from "node:crypto";

import * as XLSX from "xlsx";


const SUPPORTED_IMAGES = new Set([".jpg", ".jpeg"]);
const SUPPORTED_STRUCTURED = new Set([".csv", ".json", ".xlsx"]);
const ALLOWED_SOURCE_TYPES = new Set(["OSINT", "HUMINT", "IMINT"]);


function getExtension(filename) {
  const lastDot = filename.lastIndexOf(".");
  return lastDot === -1 ? "" : filename.slice(lastDot).toLowerCase();
}


function parseTimestamp(value) {
  if (!value) {
    return new Date().toISOString();
  }

  if (value instanceof Date) {
    return value.toISOString();
  }

  const parsed = new Date(String(value));
  return Number.isNaN(parsed.getTime()) ? new Date().toISOString() : parsed.toISOString();
}


function parseTags(value) {
  if (Array.isArray(value)) {
    return value.map((item) => String(item).trim()).filter(Boolean);
  }

  if (!value) {
    return [];
  }

  return String(value)
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}


function normalizeSourceType(value, fallback = "HUMINT") {
  const candidate = String(value || fallback).toUpperCase();
  return ALLOWED_SOURCE_TYPES.has(candidate) ? candidate : fallback;
}


function toRecord(row, filename, fallbackSource) {
  if (row.latitude === undefined || row.longitude === undefined) {
    throw new Error("Each uploaded structured record must include latitude and longitude.");
  }

  const metadata = row.metadata && typeof row.metadata === "object" && !Array.isArray(row.metadata)
    ? row.metadata
    : {};

  return {
    id: randomUUID(),
    source_type: normalizeSourceType(row.source_type, fallbackSource),
    source_name: String(row.source_name || `Upload:${filename}`),
    title: String(row.title || "Untitled Intelligence Record"),
    description: String(row.description || "No description provided."),
    latitude: Number(row.latitude),
    longitude: Number(row.longitude),
    timestamp: parseTimestamp(row.timestamp),
    confidence_score: Number(row.confidence_score ?? 0.5),
    tags: parseTags(row.tags),
    media_url: row.media_url || null,
    metadata,
    raw_payload: { ...row }
  };
}


function parseCsv(text) {
  const lines = text.split(/\r?\n/).filter((line) => line.trim());
  if (lines.length < 2) {
    return [];
  }

  const headers = splitCsvLine(lines[0]);
  return lines.slice(1).map((line) => {
    const values = splitCsvLine(line);
    return headers.reduce((row, header, index) => {
      row[header] = values[index] ?? "";
      return row;
    }, {});
  });
}


function splitCsvLine(line) {
  const values = [];
  let current = "";
  let inQuotes = false;

  for (let index = 0; index < line.length; index += 1) {
    const char = line[index];
    const next = line[index + 1];

    if (char === "\"" && inQuotes && next === "\"") {
      current += "\"";
      index += 1;
      continue;
    }

    if (char === "\"") {
      inQuotes = !inQuotes;
      continue;
    }

    if (char === "," && !inQuotes) {
      values.push(current);
      current = "";
      continue;
    }

    current += char;
  }

  values.push(current);
  return values.map((value) => value.trim());
}


function toDataUrl(file) {
  const extension = getExtension(file.name);
  const subtype = extension === ".jpg" ? "jpeg" : extension.replace(".", "");
  return file.arrayBuffer().then((buffer) => {
    const base64 = Buffer.from(buffer).toString("base64");
    return `data:image/${subtype};base64,${base64}`;
  });
}


export async function parseUpload(file) {
  const extension = getExtension(file.name || "upload.bin");

  if (SUPPORTED_IMAGES.has(extension)) {
    return [
      {
        id: randomUUID(),
        source_type: "IMINT",
        source_name: `Upload:${file.name}`,
        title: file.name.replace(extension, "").replace(/[_-]+/g, " ").trim() || "Manual imagery upload",
        description: "Manual imagery upload.",
        latitude: 34.22,
        longitude: 74.9,
        timestamp: new Date().toISOString(),
        confidence_score: 0.8,
        tags: ["manual-upload", "imagery"],
        media_url: await toDataUrl(file),
        metadata: { filename: file.name, uploaded_as: extension },
        raw_payload: { origin: "manual_upload" }
      }
    ];
  }

  if (!SUPPORTED_STRUCTURED.has(extension)) {
    throw new Error(`Unsupported file type: ${extension || "unknown"}`);
  }

  if (extension === ".json") {
    const payload = JSON.parse(await file.text());
    const rows = Array.isArray(payload) ? payload : [payload];
    return rows.map((row) => toRecord(row, file.name, "HUMINT"));
  }

  if (extension === ".csv") {
    const rows = parseCsv(await file.text());
    return rows.map((row) => toRecord(row, file.name, "HUMINT"));
  }

  if (extension === ".xlsx") {
    const workbook = XLSX.read(await file.arrayBuffer(), { type: "array" });
    const firstSheet = workbook.Sheets[workbook.SheetNames[0]];
    const rows = XLSX.utils.sheet_to_json(firstSheet, { defval: "" });
    return rows.map((row) => toRecord(row, file.name, "HUMINT"));
  }

  throw new Error(`Unsupported file type: ${extension}`);
}
