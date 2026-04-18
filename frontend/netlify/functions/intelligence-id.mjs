import { getRecordById } from "./lib/records-store.mjs";
import { jsonResponse, methodNotAllowed } from "./lib/http.mjs";


export default async (request, context) => {
  if (request.method !== "GET") {
    return methodNotAllowed("GET");
  }

  const record = await getRecordById(context.params.id);
  if (!record) {
    return jsonResponse({ detail: "Record not found" }, { status: 404 });
  }

  return jsonResponse({ item: record });
};


export const config = {
  path: "/api/intelligence/:id"
};
