import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { EquipmentService } from "../core/service.js";
import { ToolError } from "../core/errors.js";
import { findReferencesSchema, getGuideSchema, resolveEquipmentSchema } from "./tool-contracts.js";

export function registerTools(server: McpServer, service: EquipmentService): void {
  server.registerTool(
    "resolve_equipment",
    {
      title: "解析器械候选",
      description: "根据 AI 从图片读取的名称、品牌、型号、OCR 与外观特征，返回 1–3 个候选、匹配依据、是否需要确认和补拍建议。match_score 不是识别置信度，不会根据图片本身作视觉判断。",
      inputSchema: resolveEquipmentSchema.shape,
    },
    async (input) => execute(() => service.resolveEquipment(input)),
  );

  server.registerTool(
    "get_equipment_guide",
    {
      title: "获取新手指南",
      description: "按已确认的 equipment_id 获取调机、起始姿势、动作、常见错误、安全结束和速查步骤。草稿内容未经教练审核；quick/setup/safety 只返回对应章节。",
      inputSchema: getGuideSchema.shape,
    },
    async (input) => execute(() => service.getEquipmentGuide(input)),
  );

  server.registerTool(
    "find_references",
    {
      title: "查找参考资料",
      description: "按器械、语言、资料类型和核实状态返回具体参考资料或搜索入口。搜索入口的 verified=false 且 is_search_entry=true，不是已核实视频或手册。",
      inputSchema: findReferencesSchema.shape,
    },
    async (input) => execute(() => service.findReferences(input)),
  );
}

function execute<T>(operation: () => T) {
  try {
    const result = operation();
    return {
      content: [{ type: "text" as const, text: JSON.stringify(result, null, 2) }],
      structuredContent: result as Record<string, unknown>,
    };
  } catch (error) {
    const payload = error instanceof ToolError
      ? { error: error.code, message: error.message, details: error.details }
      : { error: "INTERNAL_ERROR", message: error instanceof Error ? error.message : String(error) };
    return {
      isError: true,
      content: [{ type: "text" as const, text: JSON.stringify(payload, null, 2) }],
      structuredContent: payload,
    };
  }
}

export const toolNames = ["resolve_equipment", "get_equipment_guide", "find_references"] as const;
