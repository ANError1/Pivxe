import { APP_HEADERS, MAX_OAUTH_JSON_BYTES, OAUTH_URL } from "./constants.js";
import { problem, readJsonLimited, timedFetch } from "./utils.js";

const tokens = new WeakMap();

export async function getToken(env) {
  if (!env.PIXIV_REFRESH_TOKEN || !env.PIXIV_CLIENT_ID || !env.PIXIV_CLIENT_SECRET) {
    throw problem(503, "Pixiv credentials are not configured");
  }

  let state = tokens.get(env);
  if (!state) {
    state = {};
    tokens.set(env, state);
  }

  if (state.token && state.expiresAt > Date.now() + 60_000) {
    return state.token;
  }

  if (!state.pending) {
    state.pending = refreshToken(env)
      .then((data) => {
        state.token = data.access_token;
        state.expiresAt = Date.now() + (Number(data.expires_in) || 3600) * 1000;
        return state.token;
      })
      .finally(() => {
        state.pending = null;
      });
  }

  return state.pending;
}

export function invalidateToken(env, token) {
  const state = tokens.get(env);
  if (state?.token === token) {
    state.expiresAt = 0;
  }
}

async function refreshToken(env) {
  const response = await timedFetch(OAUTH_URL, {
    method: "POST",
    redirect: "manual",
    headers: {
      ...APP_HEADERS,
      "content-type": "application/x-www-form-urlencoded",
    },
    body: new URLSearchParams({
      client_id: env.PIXIV_CLIENT_ID,
      client_secret: env.PIXIV_CLIENT_SECRET,
      grant_type: "refresh_token",
      refresh_token: env.PIXIV_REFRESH_TOKEN,
      include_policy: "true",
    }),
  });

  if (!response.ok) {
    await response.body?.cancel();
    throw problem(502, "Pixiv OAuth refresh failed");
  }

  const data = await readJsonLimited(
    response,
    MAX_OAUTH_JSON_BYTES,
    "Invalid Pixiv OAuth response"
  );

  if (typeof data.access_token !== "string" || !data.access_token) {
    throw problem(502, "Invalid Pixiv OAuth response");
  }

  return data;
}
