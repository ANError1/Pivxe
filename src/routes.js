import {
  ALLOWED_QUERY_PARAMETERS,
  API_BASE,
  ID_ROUTES,
  STATIC_ROUTES,
} from "./constants.js";
import { problem } from "./utils.js";

export function matchRoute(path) {
  const entry = STATIC_ROUTES[path];
  if (entry) return { name: entry[0], path: entry[1] };

  for (const [pattern, name, upstream, idKey] of ID_ROUTES) {
    const match = path.match(pattern);
    if (match) return { name, path: upstream, fixed: { [idKey]: match[1] } };
  }

  return null;
}

export function queryFor(name, input) {
  const allowed = ALLOWED_QUERY_PARAMETERS[name];
  const output = new URLSearchParams();

  for (const key of allowed) {
    for (const value of input.getAll(key)) {
      if (value.length > 500) {
        throw problem(400, `Parameter too long: ${key}`);
      }
      if (value) output.append(key, value);
    }
  }

  if (output.has("offset") && !/^\d{1,7}$/.test(output.get("offset"))) {
    throw problem(400, "Invalid offset");
  }

  if (["search", "searchUser"].includes(name) && !output.get("word")?.trim()) {
    throw problem(400, "Missing required query parameter: word");
  }

  if (name === "search") {
    if (!output.has("search_target")) output.set("search_target", "partial_match_for_tags");
    if (!output.has("sort")) output.set("sort", "date_desc");
  }

  if (name === "userIllusts" && !output.has("type")) {
    output.set("type", "illust");
  }

  if (name === "ranking" && !output.has("mode")) {
    output.set("mode", "day");
  }

  if (allowed.includes("filter") && !output.has("filter")) {
    output.set("filter", "for_ios");
  }

  return output;
}

export function mirrorNextUrl(next, route, local) {
  try {
    const upstream = new URL(next);
    if (upstream.origin !== API_BASE || upstream.pathname !== route.path) {
      return null;
    }
    const params = queryFor(route.name, upstream.searchParams);
    const mirror = new URL(local.pathname, local.origin);
    mirror.search = params.toString();
    return mirror.href;
  } catch {
    return null;
  }
}
