// API 配置
export const API_BASE = "https://app-api.pixiv.net";
export const OAUTH_URL = "https://oauth.secure.pixiv.net/auth/token";

// 请求头配置
export const APP_HEADERS = {
  accept: "application/json",
  "user-agent": "PixivIOSApp/7.13.3",
  "app-os": "ios",
  "app-os-version": "15.5",
  "app-version": "7.13.3",
};

// 限制常量
export const IMAGE_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/gif",
  "image/webp",
  "image/avif",
]);
export const MAX_IMAGE_BYTES = 25 * 1024 * 1024;
export const MAX_API_JSON_BYTES = 8 * 1024 * 1024;
export const MAX_OAUTH_JSON_BYTES = 64 * 1024;
export const CHUNK_TIMEOUT = 10_000;
export const FETCH_TIMEOUT = 15_000;

// 允许的 Pixiv 图片域名
export const ALLOWED_IMAGE_HOSTS = ["i.pximg.net", "s.pximg.net"];

// 路由配置
export const ID_ROUTES = [
  [/^\/api\/illust\/([1-9]\d{0,19})$/, "illust", "/v1/illust/detail", "illust_id"],
  [/^\/api\/illust\/([1-9]\d{0,19})\/comments$/, "comments", "/v1/illust/comments", "illust_id"],
  [/^\/api\/illust\/([1-9]\d{0,19})\/related$/, "related", "/v2/illust/related", "illust_id"],
  [/^\/api\/ugoira\/([1-9]\d{0,19})$/, "ugoira", "/v1/ugoira/metadata", "illust_id"],
  [/^\/api\/user\/([1-9]\d{0,19})$/, "user", "/v1/user/detail", "user_id"],
  [/^\/api\/user\/([1-9]\d{0,19})\/illusts$/, "userIllusts", "/v1/user/illusts", "user_id"],
];

export const STATIC_ROUTES = {
  "/api/search/illust": ["search", "/v1/search/illust"],
  "/api/search/user": ["searchUser", "/v1/search/user"],
  "/api/recommended": ["recommended", "/v1/illust/recommended"],
  "/api/ranking": ["ranking", "/v1/illust/ranking"],
};

export const ALLOWED_QUERY_PARAMETERS = {
  illust: ["filter"],
  comments: ["offset", "include_total_comments"],
  related: ["offset", "filter", "seed_illust_ids[]"],
  ugoira: [],
  user: ["filter"],
  userIllusts: ["type", "offset", "filter"],
  search: ["word", "search_target", "sort", "duration", "filter", "offset", "start_date", "end_date"],
  searchUser: ["word", "offset", "filter"],
  recommended: ["filter", "offset", "include_ranking_label", "min_bookmark_id_for_recent_illust", "max_bookmark_id_for_recommend"],
  ranking: ["mode", "date", "offset", "filter"],
};
