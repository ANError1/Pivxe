export function cors(response, request, env) {
  const headers = new Headers(response.headers);
  const allowed = String(env.ALLOWED_ORIGINS || "*")
    .split(",")
    .map((s) => s.trim());
  const origin = request.headers.get("Origin");

  headers.delete("Access-Control-Allow-Origin");

  if (allowed.includes("*")) {
    headers.set("Access-Control-Allow-Origin", "*");
  } else {
    headers.append("Vary", "Origin");
    if (origin && origin !== "null" && allowed.includes(origin)) {
      headers.set("Access-Control-Allow-Origin", origin);
    }
  }

  headers.set("Access-Control-Allow-Methods", "GET, OPTIONS");
  headers.set("Access-Control-Allow-Headers", "Authorization, Content-Type");
  headers.set("Access-Control-Max-Age", "600");
  headers.set("X-Content-Type-Options", "nosniff");
  headers.set("Referrer-Policy", "no-referrer");
  headers.set("X-Frame-Options", "DENY");
  headers.set("Content-Security-Policy", "default-src 'none'; frame-ancestors 'none'");
  headers.set("Permissions-Policy", "geolocation=(), microphone=(), camera=()");

  return new Response(response.body, { status: response.status, headers });
}
