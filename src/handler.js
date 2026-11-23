import { APP_HEADERS, API_BASE, MAX_API_JSON_BYTES } from "./constants.js";
import { getToken, invalidateToken } from "./auth.js";
import { matchRoute, mirrorNextUrl, queryFor } from "./routes.js";
import { proxyImage } from "./proxy.js";
import { json, problem, readJsonLimited, secureCompare, timedFetch, upstreamProblem } from "./utils.js";

export async function handle(request, env, ctx) {
  const url = new URL(request.url);

  if (request.method === "OPTIONS") {
    return new Response(null, { status: 204 });
  }

  if (request.method !== "GET") {
    return new Response(null, {
      status: 405,
      headers: { Allow: "GET, OPTIONS", "Cache-Control": "no-store" },
    });
  }

  if (url.pathname === "/healthz") {
    return json({ ok: true, service: "pixiv-api-mirror" });
  }

  if (url.pathname === "/" || url.pathname === "/api") {
    return json({
      name: "Pixiv API Mirror",
      version: "1.0.0",
      endpoints: [
        "/api/illust/:id",
        "/api/illust/:id/comments",
        "/api/illust/:id/related",
        "/api/ugoira/:id",
        "/api/user/:id",
        "/api/user/:id/illusts",
        "/api/search/illust?word=...",
        "/api/search/user?word=...",
        "/api/ranking",
        "/api/recommended",
        "/api/proxy?url=...",
      ],
    });
  }

  const hasApiKey = typeof env.API_KEY === "string" && env.API_KEY.length > 0;
  if (!hasApiKey && env.PUBLIC_API !== "true") {
    throw problem(503, "API key is not configured");
  }

  if (hasApiKey && !secureCompare(request.headers.get("Authorization"), `Bearer ${env.API_KEY}`)) {
    throw problem(401, "Unauthorized");
  }

  if (env.RATE_LIMITER) {
    const result = await env.RATE_LIMITER.limit({
      key: request.headers.get("CF-Connecting-IP") || "unknown",
    });
    if (!result.success) {
      return json({ error: "Rate limit exceeded" }, 429, { "Retry-After": "60" });
    }
  }

  if (url.pathname === "/api/proxy" || url.pathname === "/image") {
    return proxyImage(url, env, ctx);
  }

  const route = matchRoute(url.pathname);
  if (!route) throw problem(404, "Not Found");

  const params = queryFor(route.name, url.searchParams);
  for (const [key, value] of Object.entries(route.fixed || {})) {
    params.set(key, value);
  }

  const upstream = new URL(route.path, API_BASE);
  upstream.search = params.toString();

  let token = await getToken(env);
  let result = await timedFetch(upstream, {
    headers: { ...APP_HEADERS, authorization: `Bearer ${token}` },
    redirect: "manual",
  });

  if (result.status === 401) {
    await result.body?.cancel();
    invalidateToken(env, token);
    token = await getToken(env);
    result = await timedFetch(upstream, {
      headers: { ...APP_HEADERS, authorization: `Bearer ${token}` },
      redirect: "manual",
    });
  }

  if (!result.ok) {
    await result.body?.cancel();
    throw upstreamProblem(result.status);
  }

  const data = await readJsonLimited(
    result,
    MAX_API_JSON_BYTES,
    "Pixiv API response is invalid or too large"
  );

  if (data.next_url) {
    data.next_url = mirrorNextUrl(data.next_url, route, url);
  }

  return json(data);
}
