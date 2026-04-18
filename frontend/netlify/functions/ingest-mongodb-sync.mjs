import { syncMongoRecords } from "./lib/records-store.mjs";
import { jsonResponse, methodNotAllowed } from "./lib/http.mjs";


export default async (request) => {
  if (request.method !== "POST") {
    return methodNotAllowed("POST");
  }

  const payload = await syncMongoRecords();
  return jsonResponse({
    message: `Synced ${payload.items.length} record(s) from MongoDB demo feed`,
    ...payload
  });
};


export const config = {
  path: "/api/ingest/mongodb/sync"
};
