/**
 * Cloudflare Workers 环境变量接口
 */
export interface Env {
  // Pixiv OAuth 凭据
  PIXIV_REFRESH_TOKEN?: string;
  PIXIV_CLIENT_ID?: string;
  PIXIV_CLIENT_SECRET?: string;

  // API 访问控制
  API_KEY?: string;
  PUBLIC_API?: string;

  // 图片代理配置
  ENABLE_IMAGE_PROXY?: string;
  CACHE_TTL?: string;

  // CORS 配置
  ALLOWED_ORIGINS?: string;

  // 可选的限流器绑定
  RATE_LIMITER?: {
    limit: (params: { key: string }) => Promise<{ success: boolean }>;
  };
}

/**
 * 执行上下文
 */
export interface ExecutionContext {
  waitUntil(promise: Promise<any>): void;
  passThroughOnException(): void;
}

/**
 * 路由匹配结果
 */
export interface Route {
  name: string;
  path: string;
  fixed?: Record<string, string>;
}

/**
 * Token 状态
 */
export interface TokenState {
  token?: string;
  expiresAt?: number;
  pending?: Promise<string> | null;
}

/**
 * OAuth 响应
 */
export interface OAuthResponse {
  access_token: string;
  expires_in: number;
  token_type: string;
  scope: string;
  refresh_token: string;
  user: {
    profile_image_urls: Record<string, string>;
    id: string;
    name: string;
    account: string;
    mail_address: string;
    is_premium: boolean;
  };
}

/**
 * 带公开消息的错误
 */
export interface ProblemError extends Error {
  status: number;
  publicMessage: string;
}
