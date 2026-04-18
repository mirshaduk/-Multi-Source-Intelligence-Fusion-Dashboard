import { addRecords } from "./lib/records-store.mjs";
import { jsonResponse, methodNotAllowed } from "./lib/http.mjs";
import { parseUpload } from "./lib/upload-parser.mjs";


export default async (request) => {
  if (request.method !== "POST") {
    return methodNotAllowed("POST");
  }

  try {
    const formData = await request.formData();
    const file = formData.get("file");

    if (!(file instanceof File)) {
      return jsonResponse({ detail: "A file upload is required." }, { status: 400 });
    }

    const records = await parseUpload(file);
    const payload = await addRecords(records);

    return jsonResponse({
      message: `Ingested ${records.length} record(s) from ${file.name}`,
      ...payload
    });
  } catch (error) {
    return jsonResponse(
      { detail: error instanceof Error ? error.message : "Upload failed." },
      { status: 400 }
    );
  }
};


export const config = {
  path: "/api/ingest/upload"
};
