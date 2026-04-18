import { jsonResponse, methodNotAllowed } from "./lib/http.mjs";


export default async (request) => {
  if (request.method !== "GET") {
    return methodNotAllowed("GET");
  }

  return jsonResponse({
    status: "ok",
    runtime: "netlify-function"
  });
};


export const config = {
  path: "/api/health"
};
