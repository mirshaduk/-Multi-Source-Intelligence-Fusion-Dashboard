import { filterRecords } from "./lib/records-store.mjs";
import { jsonResponse, methodNotAllowed } from "./lib/http.mjs";


export default async (request) => {
  if (request.method !== "GET") {
    return methodNotAllowed("GET");
  }

  const url = new URL(request.url);
  const sourceType = url.searchParams.get("source_type") || undefined;
  const query = url.searchParams.get("query") || undefined;
  const tag = url.searchParams.get("tag") || undefined;
  const minConfidence = Number(url.searchParams.get("min_confidence") || "0");
  const maxConfidence = Number(url.searchParams.get("max_confidence") || "1");

  const payload = await filterRecords({
    sourceType,
    query,
    tag,
    minConfidence,
    maxConfidence
  });

  return jsonResponse(payload);
};


export const config = {
  path: "/api/intelligence"
};
