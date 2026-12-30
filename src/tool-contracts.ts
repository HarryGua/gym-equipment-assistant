import { z } from "zod";

export const resolveEquipmentSchema = z.object({
  name: z.string().max(200).optional().describe("视觉模型或用户读出的器械名称，不确定时不要编造"),
  brand: z.string().max(100).optional().describe("铭牌品牌；仅保留查询信息，首版不做品牌型号推断"),
  model: z.string().max(150).optional().describe("铭牌型号；只有命中已收录关键词时才参与匹配"),
  ocr_text: z.string().max(2000).optional().describe("铭牌或机身说明牌上的 OCR 原文"),
  visual_features: z.array(z.string().max(300)).max(12).optional().describe("实际观察到的结构、轨迹、座椅、钢线、压垫等特征"),
  limit: z.number().int().min(1).max(3).optional().describe("最多候选数，默认 3，最多 3"),
});

export const getGuideSchema = z.object({
  equipment_id: z.string().min(1).max(80).describe("resolve_equipment 返回的稳定器械 ID，例如 leg_press"),
  mode: z.enum(["full", "quick", "setup", "safety"]).optional().default("full"),
  locale: z.enum(["zh-CN", "en"]).optional().default("zh-CN").describe("请求语言；当前正文仅中文，英文请求会明确标注未翻译"),
});

export const findReferencesSchema = z.object({
  equipment_id: z.string().max(80).optional().describe("器械 ID；省略时查询全库"),
  language: z.string().max(20).optional().describe("语言前缀，如 zh-CN 或 en"),
  type: z.enum(["video", "manual", "web", "search"]).optional(),
  verified_only: z.boolean().optional().default(false).describe("仅返回曾实际访问核实的具体链接"),
  include_search_entries: z.boolean().optional().default(true),
  limit: z.number().int().min(1).max(100).optional().default(20),
});

export const toolContracts = {
  resolve_equipment: resolveEquipmentSchema,
  get_equipment_guide: getGuideSchema,
  find_references: findReferencesSchema,
} as const;
