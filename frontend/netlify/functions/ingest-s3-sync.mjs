import { syncS3Records } from "./lib/records-store.mjs";
import { jsonResponse, methodNotAllowed } from "./lib/http.mjs";


export default async (request) => {
  if (request.method !== "POST") {
    return methodNotAllowed("POST");
  }

  const payload = await syncS3Records();
  return jsonResponse({
    message: `Synced ${payload.items.length} record(s) from S3 demo feed`,
    ...payload
  });
};


export const config = {
  path: "/api/ingest/s3/sync"
};
