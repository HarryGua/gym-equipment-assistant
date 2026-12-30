import type { IncomingMessage, ServerResponse } from "node:http";
import { ZodError } from "zod";
import type { EquipmentService } from "../core/service.js";
import { ToolError } from "../core/errors.js";
import { createOpenApiDocument } from "./openapi.js";
import { findReferencesSchema, getGuideSchema, resolveEquipmentSchema } from "./tool-contracts.js";
import { HttpError, readJsonBody, sendJson } from "./http-utils.js";

const openApi = createOpenApiDocument();

export async function handleRestApi(
  request: IncomingMessage,
  response: ServerResponse,
  url: URL,
  service: EquipmentService,
): Promise<boolean> {
  const path = url.pathname;
  if (path === "/openapi.json" && request.method === "GET") {
    sendJson(response, 200, openApi, "public, max-age=300");
    return true;
  }
  if (path === "/openapi.json" || path === "/v1" || path.startsWith("/v1/")) {
    if (path === "/v1/equipment" && request.method === "GET") {
      sendJson(response, 200, service.listEquipment(), "public, max-age=300");
      return true;
    }

    const tool = path.startsWith("/v1/tools/") ? path.slice("/v1/tools/".length) : null;
    if (tool && request.method === "POST") {
      const body = await readJsonBody(request);
      const result = await callTool(tool, body, service);
      sendJson(response, 200, result);
      return true;
    }

    if (tool || path === "/v1/equipment") {
      response.setHeader("allow", path === "/v1/equipment" ? "GET, OPTIONS" : "POST, OPTIONS");
      throw new HttpError(405, "method_not_allowed", "该路径不支持此 HTTP 方法");
    }
    throw new HttpError(404, "not_found", "API 路径不存在；请查看 /openapi.json");
  }
  return false;
}

async function callTool(tool: string, body: unknown, service: EquipmentService): Promise<unknown> {
  try {
    if (tool === "resolve_equipment") {
      const input = resolveEquipmentSchema.parse(body);
      return service.resolveEquipment(input);
    }
    if (tool === "get_equipment_guide") {
      const input = getGuideSchema.parse(body);
      return service.getEquipmentGuide(input);
    }
    if (tool === "find_references") {
      const input = findReferencesSchema.parse(body);
      return service.findReferences(input);
    }
    throw new HttpError(404, "tool_not_found", `未知工具：${tool}`);
  } catch (error) {
    if (error instanceof HttpError) throw error;
    if (error instanceof ZodError) {
      throw new HttpError(400, "INVALID_INPUT", "工具参数不符合 OpenAPI Schema", error.issues);
    }
    if (error instanceof ToolError) {
      const status = error.code === "EQUIPMENT_NOT_FOUND" ? 404 : 400;
      throw new HttpError(status, error.code, error.message, error.details);
    }
    throw error;
  }
}
