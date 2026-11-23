import { FETCH_TIMEOUT } from "./constants.js";

export function problem(status, message) {
  return Object.assign(new Error(message), { status, publicMessage: message });
}

export function upstreamProblem(status) {
  if (status === 404) return problem(404, "Not Found");
  if (status === 429) return problem(429, "Pixiv upstream rate limit reached");
  return problem(502, "Pixiv upstream request failed");
}

export function secureCompare(a, b) {
  if (typeof a !== "string" || typeof b !== "string") return false;
  const aLen = a.length;
  const bLen = b.length;
  const maxLen = Math.max(aLen, bLen);
  let result = aLen ^ bLen;
  for (let i = 0; i < maxLen; i++) {
    const aChar = i < aLen ? a.charCodeAt(i) : 0;
    const bChar = i < bLen ? b.charCodeAt(i) : 0;
    result |= aChar ^ bChar;
  }
  return result === 0;
}

export function timedFetch(url, init) {
  return fetch(url, { ...init, signal: AbortSignal.timeout(FETCH_TIMEOUT) });
}

export function json(data, status = 200, headers = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      ...headers,
    },
  });
}

export async function readJsonLimited(response, maxBytes, errorMessage) {
  const contentLength = response.headers.get("content-length");
  if (contentLength !== null && Number(contentLength) > maxBytes) {
    await response.body?.cancel().catch(() => {});
    throw problem(502, errorMessage);
  }
  if (!response.body) throw problem(502, errorMessage);

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  const chunks = [];
  let total = 0;

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > maxBytes) throw problem(502, errorMessage);
      chunks.push(decoder.decode(value, { stream: true }));
    }
  } catch (err) {
    await reader.cancel().catch(() => {});
    if (err?.status) throw err;
    throw problem(502, errorMessage);
  }

  try {
    chunks.push(decoder.decode());
    return JSON.parse(chunks.join(""));
  } catch {
    throw problem(502, errorMessage);
  }
}

export function isValidHostname(hostname) {
  if (hostname.includes("xn--") || /[^\x00-\x7F]/.test(hostname)) {
    return false;
  }
  return true;
}

export function hasPathTraversal(pathname) {
  const path = pathname.toLowerCase();
  if (path.includes("..") || path.includes("%2e") || path.includes("%252e")) {
    return true;
  }
  if (pathname.includes("..") || /\.\.|%2e|%252e/i.test(pathname)) {
    return true;
  }
  return false;
}
