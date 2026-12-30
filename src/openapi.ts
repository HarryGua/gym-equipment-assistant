import { z } from "zod";
import { findReferencesSchema, getGuideSchema, resolveEquipmentSchema } from "./tool-contracts.js";

const jsonSchemas = Object.fromEntries(
  Object.entries({
    ResolveEquipmentRequest: resolveEquipmentSchema,
    GetEquipmentGuideRequest: getGuideSchema,
    FindReferencesRequest: findReferencesSchema,
  }).map(([name, schema]) => {
    const converted = z.toJSONSchema(schema, { target: "draft-2020-12", io: "input" }) as Record<string, unknown>;
    delete converted.$schema;
    return [name, converted];
  }),
);

export function createOpenApiDocument(): Record<string, unknown> {
  const toolPath = (tool: string, requestSchema: string, summary: string, description: string) => ({
    post: {
      operationId: tool,
      summary,
      description,
      tags: ["tools"],
      requestBody: {
        required: true,
        content: { "application/json": { schema: { $ref: `#/components/schemas/${requestSchema}` } } },
      },
      responses: {
        "200": {
          description: "工具成功结果。业务内容字段与 MCP structuredContent 相同。",
          content: { "application/json": { schema: { type: "object", additionalProperties: true } } },
        },
        "400": { $ref: "#/components/responses/BadRequest" },
        "401": { $ref: "#/components/responses/Unauthorized" },
        "404": { $ref: "#/components/responses/NotFound" },
        "429": { $ref: "#/components/responses/RateLimited" },
        "413": { $ref: "#/components/responses/BodyTooLarge" },
      },
    },
  });

  return {
    openapi: "3.1.0",
    info: {
      title: "健身器械 AI 助手公共 API",
      version: "0.2.0",
      description: "只读的器械候选、新手指南与参考资料接口。不直接读取图片，不提供视觉识别或写入能力。match_score 不是识别置信度；指南均为未经教练审核的通用草稿。",
    },
    servers: [{ url: "/", description: "与当前 API 同源" }],
    security: [{ bearerAuth: [] }],
    paths: {
      "/health": {
        get: {
          operationId: "health",
          summary: "健康检查",
          security: [],
          tags: ["operations"],
          responses: { "200": { description: "服务与数据已加载" } },
        },
      },
      "/openapi.json": {
        get: {
          operationId: "openApi",
          summary: "获取 OpenAPI 3.1 文档",
          security: [],
          tags: ["operations"],
          responses: { "200": { description: "本文件" } },
        },
      },
      "/v1/equipment": {
        get: {
          operationId: "listEquipment",
          summary: "列出已收录器械和指南覆盖级别",
          tags: ["equipment"],
          responses: {
            "200": { description: "器械身份列表" },
            "401": { $ref: "#/components/responses/Unauthorized" },
            "429": { $ref: "#/components/responses/RateLimited" },
          },
        },
      },
      "/v1/tools/resolve_equipment": toolPath(
        "resolve_equipment",
        "ResolveEquipmentRequest",
        "解析器械候选",
        "根据 AI 从图片读取的名称、OCR、型号和外观特征返回最多 3 个候选。证据不足时返回 needs_confirmation 或 needs_more_evidence。",
      ),
      "/v1/tools/get_equipment_guide": toolPath(
        "get_equipment_guide",
        "GetEquipmentGuideRequest",
        "获取新手指南",
        "按已确认 equipment_id 返回 full、quick、setup 或 safety 内容，以及草稿版本和参考资料。",
      ),
      "/v1/tools/find_references": toolPath(
        "find_references",
        "FindReferencesRequest",
        "查找参考资料",
        "verified=true 表示曾访问具体页面；is_search_entry=true 表示动态搜索入口，不是已核实视频或手册。",
      ),
    },
    components: {
      securitySchemes: {
        bearerAuth: {
          type: "http",
          scheme: "bearer",
          bearerFormat: "静态访问令牌；匿名只读模式开启时可省略。生产环境应由反向代理或身份服务实施最终鉴权。",
        },
      },
      schemas: {
        ...jsonSchemas,
        Error: {
          type: "object",
          required: ["error", "message"],
          properties: {
            error: { type: "string" },
            message: { type: "string" },
            details: {},
          },
        },
      },
      responses: {
        BadRequest: { description: "JSON、字段或参数无效", content: { "application/json": { schema: { $ref: "#/components/schemas/Error" } } } },
        Unauthorized: { description: "缺少或错误的 Bearer 令牌", content: { "application/json": { schema: { $ref: "#/components/schemas/Error" } } } },
        NotFound: { description: "equipment_id 或路径不存在", content: { "application/json": { schema: { $ref: "#/components/schemas/Error" } } } },
        RateLimited: { description: "超过每 IP 请求限制；请查看 RateLimit 头并稍后重试", headers: { "Retry-After": { schema: { type: "integer" } } } },
        BodyTooLarge: { description: "请求体超过 1 MiB" },
      },
    },
    "x-public-data-notice": "具体网页和手册的权利归原作者；图片测试集不通过此 API 分发。代码与数据的开源许可需在正式公开前由项目所有者确定。",
    "x-code-license": "Apache-2.0",
    "x-data-license": "CC BY 4.0",
  };
}
