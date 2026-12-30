import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { createService, EquipmentService } from "../core/service.js";
import { registerTools } from "./mcp-tools.js";

export function createMcpServer(service?: EquipmentService): McpServer {
  const server = new McpServer({
    name: "gym-equipment-assistant",
    version: "0.1.0",
  }, {
    capabilities: { tools: {} },
    instructions: "识别器械时先使用 resolve_equipment。证据不足或存在易混候选时必须请用户确认，不要硬报品牌型号。确认后先讲调机与安全，再讲动作；只能依据 get_equipment_guide 和 find_references 的返回内容回答，不得编造重量、次数、视频或型号。",
  });
  registerTools(server, service ?? createService());
  return server;
}
