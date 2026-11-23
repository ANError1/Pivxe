import {
  ALLOWED_IMAGE_HOSTS,
  APP_HEADERS,
  CHUNK_TIMEOUT,
  IMAGE_TYPES,
  MAX_IMAGE_BYTES,
} from "./constants.js";
import { hasPathTraversal, isValidHostname, problem, timedFetch, upstreamProblem } from "./utils.js";

export async function proxyImage(url, env, ctx) {
  if (env.ENABLE_IMAGE_PROXY === "false") {
    throw problem(403, "Image proxy disabled");
  }

  let target;
  try {
    target = new URL(url.searchParams.get("url"));
  } catch {
    throw problem(400, "Invalid image URL");
  }

  if (
    target.protocol !== "https:" ||
    target.username ||
    target.password ||
    target.port ||
    !ALLOWED_IMAGE_HOSTS.includes(target.hostname)
  ) {
    throw problem(403, "Only approved Pixiv image hosts are allowed");
  }

  if (!isValidHostname(target.hostname)) {
    throw problem(403, "International domain names not allowed");
  }

  if (hasPathTraversal(target.pathname)) {
    throw problem(403, "Path traversal attempt detected");
  }

  target.search = "";
  target.hash = "";

  const configuredTtl = Math.max(0, Math.min(86400, Number(env.CACHE_TTL) || 0));
  const ttl = env.API_KEY ? 0 : configuredTtl;
  const cache = ttl > 0 && typeof caches !== "undefined" ? caches.default : null;
  const key = cache
    ? new Request(
        new URL(`/__image_cache_v1/${encodeURIComponent(target.href)}`, url.origin)
      )
    : null;

  if (cache) {
    const hit = await cache.match(key);
    if (hit) return hit;
  }

  const response = await timedFetch(target, {
    redirect: "manual",
    headers: {
      referer: "https://www.pixiv.net/",
      "user-agent": APP_HEADERS["user-agent"],
    },
  });

  if (!response.ok) {
    await response.body?.cancel();
    throw upstreamProblem(response.status);
  }

  const type = (response.headers.get("content-type") || "")
    .split(";")[0]
    .trim()
    .toLowerCase();

  if (!IMAGE_TYPES.has(type)) {
    await response.body?.cancel();
    throw problem(502, "Upstream did not return a supported image");
  }

  const contentLength = response.headers.get("content-length");
  const length = contentLength === null ? NaN : Number(contentLength);

  if (Number.isFinite(length) && length > 0) {
    if (length > MAX_IMAGE_BYTES) {
      await response.body?.cancel();
      throw problem(413, "Image exceeds 25 MiB limit");
    }
  } else if (length === 0) {
    await response.body?.cancel();
    throw problem(502, "Empty image response");
  }

  let streamedSize = 0;
  let lastChunkTime = Date.now();

  const body = response.body
    ? response.body.pipeThrough(
        new TransformStream({
          transform(chunk, controller) {
            const now = Date.now();
            if (now - lastChunkTime > CHUNK_TIMEOUT) {
              controller.error(new Error("chunk timeout"));
              return;
            }
            lastChunkTime = now;
            streamedSize += chunk.byteLength;
            if (streamedSize > MAX_IMAGE_BYTES) {
              controller.error(new Error("image exceeds limit"));
              return;
            }
            controller.enqueue(chunk);
          },
        })
      )
    : null;

  const image = new Response(body, {
    headers: {
      "Content-Type": type,
      "Cache-Control": ttl > 0 ? `public, max-age=${ttl}` : "no-store",
    },
  });

  if (cache && ctx?.waitUntil) {
    ctx.waitUntil(cache.put(key, image.clone()).catch(() => {}));
  }

  return image;
}
