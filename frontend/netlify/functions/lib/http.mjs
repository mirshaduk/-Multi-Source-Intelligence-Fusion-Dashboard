export function jsonResponse(payload, init = {}) {
  const headers = new Headers(init.headers || {});
  headers.set("content-type", "application/json; charset=utf-8");
  return new Response(JSON.stringify(payload), { ...init, headers });
}


export function methodNotAllowed(allowed) {
  return jsonResponse(
    { detail: `Method not allowed. Use ${allowed}.` },
    {
      status: 405,
      headers: { allow: allowed }
    }
  );
}
