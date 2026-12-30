#!/usr/bin/env node
import { createServer, type Server } from "node:http";
import { timingSafeEqual } from "node:crypto";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import { createMcpServer } from "./create-server.js";
import { createService, type EquipmentService } from "../core/service.js";
import { BodyTooLargeError, HttpError, readJsonBody, sendJson, setCommonHeaders } from "./http-utils.js";
import { handleRestApi } from "./rest-api.js";
import { RateLimiter } from "./rate-limit.js";

export interface HttpServerConfig {
  port: number;
  host: string;
  authToken?: string;
  allowAnonymousReadonly: boolean;
  rateLimitPerMinute: number;
  trustProxy: boolean;
  trustProxyHops: number;
}

export function loadConfig(env: NodeJS.ProcessEnv = process.env): HttpServerConfig {
  const host = env.HOST ?? "127.0.0.1";
  const authToken = env.MCP_AUTH_TOKEN?.trim() || undefined;
  const allowAnonymousReadonly = env.ALLOW_ANONYMOUS_READONLY === "true";
  const isLoopback = ["127.0.0.1", "localhost", "::1"].includes(host);
  if (!isLoopback && !authToken && !allowAnonymousReadonly) {
    throw new Error("Refusing non-loopback binding: set MCP_AUTH_TOKEN or ALLOW_ANONYMOUS_READONLY=true. Use HTTPS behind a reverse proxy.");
  }
  if (allowAnonymousReadonly && !isLoopback && !env.RATE_LIMIT_PER_MINUTE) {
    throw new Error("Public anonymous mode requires an explicit RATE_LIMIT_PER_MINUTE (recommended 60–300).");
  }
  return {
    host,
    port: readInteger(env.PORT, 3000),
    ...(authToken ? { authToken } : {}),
    allowAnonymousReadonly,
    rateLimitPerMinute: readInteger(env.RATE_LIMIT_PER_MINUTE, 120),
    trustProxy: env.TRUST_PROXY === "true",
    trustProxyHops: readInteger(env.TRUST_PROXY_HOPS, 1),
  };
}

export function createHttpServer(service: EquipmentService, config: HttpServerConfig): Server {
  const limiter = new RateLimiter(config.rateLimitPerMinute, config.trustProxy, config.trustProxyHops);

  return createServer(async (request, response) => {
    setCommonHeaders(response);
    if (request.method === "OPTIONS") {
      response.writeHead(204);
      response.end();
      return;
    }

    let url: URL;
    try {
      url = new URL(request.url ?? "/", `http://${request.headers.host ?? "localhost"}`);
    } catch {
      sendJson(response, 400, { error: "invalid_request_url", message: "请求 URL 或 Host 无效" });
      return;
    }
    const publicPath = ["/health", "/openapi.json", "/llms.txt", "/"].includes(url.pathname);
    if (!publicPath && !limiter.check(request, response)) {
      sendJson(response, 429, { error: "rate_limited", message: "请求过于频繁，请稍后重试" });
      return;
    }

    try {
      if (request.method === "GET" && url.pathname === "/health") {
        sendJson(response, 200, {
          status: "ok",
          service: "gym-equipment-assistant",
          transport: "streamable-http",
          api: "rest+openapi",
        }, "public, max-age=10");
        return;
      }
      if (request.method === "GET" && url.pathname === "/llms.txt") {
        response.writeHead(200, {
          "content-type": "text/plain; charset=utf-8",
          "cache-control": "public, max-age=300",
          "x-content-type-options": "nosniff",
        });
        response.end(`# 健身器械 AI 助手\n\n只读器械候选、新手指南和参考资料。\n\n- OpenAPI: /openapi.json\n- MCP: /mcp (Streamable HTTP, POST)\n- 器械列表: /v1/equipment\n- 工具: /v1/tools/resolve_equipment, /v1/tools/get_equipment_guide, /v1/tools/find_references\n- 认证: Bearer token；若服务启用匿名只读则无需认证。\n- 限制: 服务不读取图片、不提供视觉模型；match_score 不是识别置信度。\n- 内容: 所有指南均为未经教练审核的通用草稿；型号安全锁和调节方式以现场说明书及工作人员指导为准。\n`);
        return;
      }
      if (request.method === "GET" && url.pathname === "/") {
        sendJson(response, 200, {
          name: "gym-equipment-assistant",
          version: "0.2.0",
          documentation: "/openapi.json",
          llms: "/llms.txt",
          mcp: "/mcp",
          equipment: "/v1/equipment",
          notice: "ReadOnly. Guides are unreviewed drafts. No image upload or vision inference is provided.",
        }, "public, max-age=300");
        return;
      }
      if (!publicPath && !isAuthorized(request, config)) {
        response.setHeader("www-authenticate", 'Bearer realm="gym-equipment"');
        sendJson(response, 401, { error: "unauthorized", message: "需要有效的 Bearer 令牌，或启用匿名只读模式" });
        return;
      }

      const handledByRest = await handleRestApi(request, response, url, service);
      if (handledByRest) return;

      if (url.pathname !== "/mcp") {
        sendJson(response, 404, {
          error: "not_found",
          message: "Use POST /mcp, /v1/tools/<tool>, GET /v1/equipment, or /openapi.json",
        });
        return;
      }
      if (request.method !== "POST") {
        response.setHeader("allow", "POST, OPTIONS");
        throw new HttpError(405, "method_not_allowed", "MCP 无状态入口使用 POST");
      }

      const body = await readJsonBody(request);
      const server = createMcpServer(service);
      const transport = new StreamableHTTPServerTransport({ enableJsonResponse: true });
      response.on("close", () => {
        void transport.close();
        void server.close();
      });
      await server.connect(transport);
      await transport.handleRequest(request, response, body);
    } catch (error) {
      if (error instanceof BodyTooLargeError) {
        sendJson(response, 413, { error: "body_too_large", message: "请求体不能超过 1 MiB" });
        return;
      }
      if (error instanceof HttpError) {
        sendJson(response, error.status, {
          error: error.code,
          message: error.message,
          ...(error.details !== undefined ? { details: error.details } : {}),
        });
        return;
      }
      console.error("HTTP request failed", error instanceof Error ? error.stack ?? error.message : error);
      sendJson(response, 500, { error: "internal_error", message: "服务处理请求时发生错误" });
    }
  }).on("close", () => limiter.close());
}

function isAuthorized(request: IncomingMessageLike, config: HttpServerConfig): boolean {
  if (config.allowAnonymousReadonly) return true;
  if (!config.authToken) return false;
  const authorization = request.headers.authorization ?? "";
  if (!authorization.startsWith("Bearer ")) return false;
  const provided = authorization.slice("Bearer ".length);
  const expectedBuffer = Buffer.from(config.authToken);
  const providedBuffer = Buffer.from(provided);
  return expectedBuffer.length === providedBuffer.length && timingSafeEqual(expectedBuffer, providedBuffer);
}

interface IncomingMessageLike {
  headers: { authorization?: string };
}

function readInteger(value: string | undefined, fallback: number): number {
  if (!value) return fallback;
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed > 0 && parsed <= 100_000 ? parsed : fallback;
}

const isEntrypoint = process.argv[1] && import.meta.url === new URL(`file:///${process.argv[1].replaceAll("\\", "/")}`).href;
if (isEntrypoint) {
  const config = loadConfig();
  const service = createService();
  const server = createHttpServer(service, config);
  server.listen(config.port, config.host, () => {
    console.log(`Gym equipment service listening on http://${config.host}:${config.port}`);
    console.log(`MCP: /mcp | REST: /v1/tools/* | OpenAPI: /openapi.json | anonymous=${config.allowAnonymousReadonly}`);
  });

  const shutdown = (signal: string) => {
    console.log(`Received ${signal}; closing HTTP server...`);
    server.close(() => process.exit(0));
    setTimeout(() => process.exit(1), 10_000).unref();
  };
  process.on("SIGINT", () => shutdown("SIGINT"));
  process.on("SIGTERM", () => shutdown("SIGTERM"));
}
