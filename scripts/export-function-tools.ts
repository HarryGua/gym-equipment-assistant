import { writeFileSync } from "node:fs";
import { z } from "zod";
import { toolContracts } from "../src/tool-contracts.js";

const descriptions: Record<keyof typeof toolContracts, string> = {
  resolve_equipment: "根据 AI 从图片读取的名称、品牌、型号、OCR 与外观特征返回最多 3 个器械候选。match_score 不是识别置信度；不确定时必须让用户确认或补拍。",
  get_equipment_guide: "按已确认 equipment_id 获取 full、quick、setup 或 safety 新手指南。返回内容为未经教练审核的草稿，不得自行补充重量、次数或型号安全锁。",
  find_references: "按器械、语言、类型和核实状态返回参考资料。is_search_entry=true 的结果只是搜索入口，不是已核实视频或手册。",
};

const tools = Object.entries(toolContracts).map(([name, schema]) => {
  const parameters = z.toJSONSchema(schema, { target: "draft-2020-12", io: "input" }) as Record<string, unknown>;
  delete parameters.$schema;
  return {
    type: "function",
    function: {
      name,
      description: descriptions[name as keyof typeof toolContracts],
      parameters,
    },
  };
});

const output = {
  schema_version: "1.0.0",
  format: "OpenAI-compatible tools array; adapt URL/body wrapping for other model providers",
  endpoint: "POST https://YOUR_DOMAIN/v1/tools/<tool_name>",
  tools,
};
writeFileSync("configs/openai-function-tools.json", `${JSON.stringify(output, null, 2)}\n`, "utf8");
console.log(`Exported ${tools.length} function tools to configs/openai-function-tools.json`);
