import { EquipmentStore } from "./store.js";
import { ToolError } from "./errors.js";
import { compactText, diceCoefficient, normalizeText, tokenize } from "./normalize.js";
import type {
  Equipment,
  EquipmentCandidate,
  FindReferencesInput,
  GetGuideInput,
  Guide,
  ResolveEquipmentInput,
  ResolveEquipmentResult,
  Reference,
} from "./types.js";

const DEFAULT_PHOTOS = [
  "从斜前方拍摄整机，保留座椅、踏板/握把、配重和主要支架",
  "拍摄铭牌或品牌型号说明，避免反光",
  "拍摄座椅、靠背、压垫或滑轮的调节区域，以及安全锁/挂钩",
];

export class EquipmentService {
  constructor(private readonly store: EquipmentStore) {}

  storeSummary() {
    return {
      equipment_count: this.store.equipment.length,
      guide_count: this.store.guides.length,
      full_guide_count: this.store.guides.filter((guide) => guide.detail_level === "full").length,
      specific_reference_count: this.store.references.filter((reference) => !reference.is_search_entry).length,
      verified_specific_reference_count: this.store.references.filter((reference) => reference.verified && !reference.is_search_entry).length,
      data_updated_at: this.store.updatedAt,
      equipment_ids: this.store.equipment.map((equipment) => equipment.id),
    };
  }

  listEquipment() {
    return {
      count: this.store.equipment.length,
      data_license: "CC BY 4.0; attribution: Gym Equipment Assistant contributors; https://creativecommons.org/licenses/by/4.0/",
      equipment: this.store.equipment.map((equipment) => ({
        equipment_id: equipment.id,
        canonical_name: equipment.names["zh-CN"][0] ?? equipment.id,
        names: equipment.names,
        category: equipment.category,
        detail_level: equipment.detail_level,
        guide_id: equipment.guide_id,
      })),
    };
  }

  resolveEquipment(input: ResolveEquipmentInput): ResolveEquipmentResult {
    const limit = clampInteger(input.limit ?? 3, 1, 3);
    const query = {
      ...(input.name?.trim() ? { name: input.name.trim() } : {}),
      ...(input.brand?.trim() ? { brand: input.brand.trim() } : {}),
      ...(input.model?.trim() ? { model: input.model.trim() } : {}),
      ...(input.ocr_text?.trim() ? { ocr_text: input.ocr_text.trim() } : {}),
      ...(input.visual_features?.length ? { visual_features: input.visual_features } : {}),
    };

    const scored = this.store.equipment
      .map((equipment) => ({ equipment, ...this.scoreEquipment(equipment, query) }))
      .filter((candidate) => candidate.score >= 6 && candidate.evidence.length > 0)
      .sort((a, b) => b.score - a.score || a.equipment.id.localeCompare(b.equipment.id));

    const top = scored[0];
    const second = scored[1];
    const exactTop = top?.evidence.some((item) => item.kind === "exact_alias" || (item.kind === "ocr" && top.score >= 90));
    const clearWinner = top !== undefined && exactTop === true && top.score >= 90 && (!second || top.score - second.score >= 12);
    const status = !top ? "needs_more_evidence" : clearWinner ? "matched" : "needs_confirmation";

    let selected = scored.slice(0, limit);
    if (status === "needs_confirmation" && top && selected.length < limit) {
      const relatedIds = top.equipment.confusable_with;
      for (const id of relatedIds) {
        if (selected.length >= limit) break;
        if (selected.some((item) => item.equipment.id === id)) continue;
        const related = this.store.equipment.find((item) => item.id === id);
        if (!related) continue;
        selected.push({
          equipment: related,
          score: 0,
          evidence: [{
            kind: "confusable" as const,
            matched: top.equipment.id,
            detail: `与首选候选 ${top.equipment.id} 易混，仅用于人工区分，不代表图片相似分数`,
          }],
        });
      }
    }

    const candidates: EquipmentCandidate[] = selected.map((item) => ({
      equipment_id: item.equipment.id,
      canonical_name: equipmentName(item.equipment),
      aliases: [...item.equipment.names["zh-CN"], ...item.equipment.names.en],
      guide_id: item.equipment.guide_id,
      detail_level: item.equipment.detail_level,
      match_score: item.score,
      score_kind: "lexical_relevance_not_probability",
      evidence: item.evidence,
    }));

    const suggestedPhotos = [...DEFAULT_PHOTOS];
    if (top && status !== "matched") {
      suggestedPhotos.unshift(`补拍能区分“${equipmentName(top.equipment)}”与易混器械的整体结构、运动轨迹或调节部位`);
    }
    if (!input.brand && !input.model && !input.ocr_text) {
      suggestedPhotos.push("如机身上有品牌或型号，请补拍清晰铭牌；当前没有铭牌证据");
    }

    return {
      status,
      query_received: query,
      candidates,
      needs_user_confirmation: status !== "matched",
      suggested_photos: [...new Set(suggestedPhotos)].slice(0, 5),
      notice: top
        ? "match_score 是名称/OCR/特征的检索相关度，不是视觉识别置信度。外观相似或证据不足时必须让用户确认，不得据此断言具体品牌型号。"
        : "未找到可匹配的器械。请补拍整机、铭牌和调节区域，或直接输入机身上的名称；不要猜测为已收录器械。",
    };
  }

  getEquipmentGuide(input: GetGuideInput) {
    if (!input.equipment_id?.trim()) {
      throw new ToolError("INVALID_EQUIPMENT_ID", "equipment_id 不能为空");
    }
    const equipment = this.store.getEquipment(input.equipment_id.trim());
    const guide = this.store.getGuide(equipment.id);
    const mode = input.mode ?? "full";
    const locale = input.locale ?? "zh-CN";
    if (!["full", "quick", "setup", "safety"].includes(mode)) {
      throw new ToolError("INVALID_GUIDE_MODE", `不支持的指南模式：${String(mode)}`);
    }
    if (!["zh-CN", "en"].includes(locale)) {
      throw new ToolError("INVALID_LOCALE", `不支持的语言：${String(locale)}；当前支持 zh-CN 和 en`);
    }
    const references = this.findReferences({
      equipment_id: equipment.id,
      include_search_entries: true,
      verified_only: false,
      limit: 30,
    });

    return {
      equipment: {
        id: equipment.id,
        canonical_name: equipmentName(equipment),
        names: equipment.names,
        category: equipment.category,
        summary: equipment.summary ?? guide.summary,
      },
      mode,
      requested_locale: locale,
      content_locale: "zh-CN",
      localization_notice: locale === "en"
        ? "当前指南仅有中文内容；器械英文名已返回，未提供未经翻译的英文教程。"
        : "指南为中文通用初稿；现场器械的调节、限位和安全锁以具体型号及工作人员说明为准。",
      content: selectGuideContent(guide, mode),
      content_status: {
        detail_level: guide.detail_level,
        status: guide.status,
        version: guide.version,
        updated_at: guide.updated_at,
        origin: guide.content_origin,
        reviewer: guide.reviewer ?? null,
        reviewed_at: guide.reviewed_at ?? null,
        source_ids: guide.source_ids,
        source_notice: guide.source_ids.length === 0
          ? "暂无已逐条核对并用于本指南的编写来源；references 中的具体网页/说明书仅作延伸阅读，不表示已审核或逐字支持全部步骤。"
          : "source_ids 记录已登记的编写来源；具体参考链接的核实状态见 references。",
      },
      references: references.references,
      safety_notice: "出现锐痛、麻木、眩晕、胸痛或无法控制重量时，立即停止并寻求现场工作人员或专业医疗帮助；不要自行增加重量或尝试不熟悉的动作。",
    };
  }

  findReferences(input: FindReferencesInput = {}) {
    if (input.equipment_id) this.store.getEquipment(input.equipment_id);
    if (input.type && !["video", "manual", "web", "search"].includes(input.type)) {
      throw new ToolError("INVALID_REFERENCE_TYPE", `不支持的资料类型：${input.type}`);
    }
    const includeSearch = input.include_search_entries ?? true;
    const limit = clampInteger(input.limit ?? 20, 1, 100);
    const language = input.language?.toLowerCase().split("-")[0];
    const filtered = this.store.references
      .filter((reference) => !input.equipment_id || reference.equipment_id === input.equipment_id)
      .filter((reference) => !input.type || reference.type === input.type)
      .filter((reference) => !input.verified_only || reference.verified)
      .filter((reference) => includeSearch || !reference.is_search_entry)
      .filter((reference) => {
        if (!language) return true;
        return reference.language.toLowerCase().split("-")[0] === language;
      })
      .sort((a, b) => {
        if (a.is_search_entry !== b.is_search_entry) return a.is_search_entry ? 1 : -1;
        if (a.verified !== b.verified) return a.verified ? -1 : 1;
        return a.title.localeCompare(b.title, "zh-CN");
      });
    const references = filtered.slice(0, limit);
    return {
      equipment_id: input.equipment_id ?? null,
      total_matching: filtered.length,
      returned: references.length,
      verified_specific_count: references.filter((item) => item.verified && !item.is_search_entry).length,
      search_entry_count: references.filter((item) => item.is_search_entry).length,
      references,
      notice: "verified=true 仅表示曾按记录日期访问到具体页面，不代表内容已由教练审核。搜索入口不是具体视频或手册，也从未标记为已核实。",
    };
  }

  private scoreEquipment(equipment: Equipment, query: Omit<ResolveEquipmentInput, "limit">): { score: number; evidence: EquipmentCandidate["evidence"] } {
    let score = 0;
    const evidence: EquipmentCandidate["evidence"] = [];
    const names = [...equipment.names["zh-CN"], ...equipment.names.en];
    const idName = equipment.id.replaceAll("_", " ");

    if (query.name?.trim()) {
      const result = this.matchAliases(query.name, [...names, idName], "exact_alias");
      if (result) {
        score += result.points;
        evidence.push({ kind: "exact_alias", matched: result.matched, detail: `名称匹配“${result.matched}”` });
      } else {
        const fuzzy = bestFuzzy(query.name, names);
        if (fuzzy.score >= 0.46) {
          const points = Math.round(18 + fuzzy.score * 42);
          score += points;
          evidence.push({ kind: "fuzzy", matched: fuzzy.matched, detail: `名称与别名“${fuzzy.matched}”相似，相似度 ${fuzzy.score.toFixed(2)}` });
        }
      }
    }

    if (query.model?.trim()) {
      const model = normalizeText(query.model);
      const knownModel = equipment.ocr_keywords.some((keyword) => normalizeText(keyword) === model);
      if (knownModel) {
        score += 112;
        evidence.push({ kind: "exact_alias", matched: query.model, detail: "型号/关键词精确匹配" });
      }
    }

    if (query.ocr_text?.trim()) {
      let bestOcr: { keyword: string; points: number } | null = null;
      for (const keyword of equipment.ocr_keywords) {
        if (phraseAppears(query.ocr_text, keyword)) {
          const points = normalizeText(query.ocr_text) === normalizeText(keyword) ? 110 : 82 + Math.min(keyword.length, 20);
          if (!bestOcr || points > bestOcr.points) bestOcr = { keyword, points };
        }
      }
      if (bestOcr) {
        score += bestOcr.points;
        evidence.push({ kind: "ocr", matched: bestOcr.keyword, detail: `OCR 文本包含器械关键词“${bestOcr.keyword}”` });
      }
    }

    const features = query.visual_features?.map((item) => item.trim()).filter(Boolean) ?? [];
    let visualPoints = 0;
    for (const feature of features) {
      let best = { value: "", score: 0 };
      for (const known of equipment.visual_features) {
        const similarity = featureSimilarity(feature, known);
        if (similarity > best.score) best = { value: known, score: similarity };
      }
      if (best.score >= 0.34) {
        const points = Math.min(16, Math.round(5 + best.score * 12));
        visualPoints += points;
        evidence.push({ kind: "visual", matched: feature, detail: `外观描述与“${best.value}”相关（${best.score.toFixed(2)}）` });
      }
    }
    score += Math.min(28, visualPoints);

    return { score, evidence };
  }

  private matchAliases(input: string, aliases: string[], kind: "exact_alias" | "ocr"): { matched: string; points: number } | null {
    const normalizedInput = normalizeText(input);
    const compactInput = compactText(input);
    for (const alias of aliases) {
      const normalizedAlias = normalizeText(alias);
      if (normalizedInput === normalizedAlias || compactInput === compactText(alias)) {
        return { matched: alias, points: kind === "exact_alias" ? 120 : 110 };
      }
    }
    for (const alias of aliases) {
      if (phraseAppears(input, alias) && isSafeSubstringAlias(alias)) {
        return { matched: alias, points: 96 + Math.min(alias.length, 12) };
      }
      const compactInput = compactText(input);
      const compactAlias = compactText(alias);
      if (/[\u4e00-\u9fff]/.test(input) && compactInput.length >= 3 && compactAlias.includes(compactInput)) {
        return { matched: alias, points: 98 + Math.min(alias.length, 12) };
      }
    }
    return null;
  }
}

function selectGuideContent(guide: Guide, mode: NonNullable<GetGuideInput["mode"]>) {
  switch (mode) {
    case "quick":
      return {
        quick_steps: guide.quick_steps,
        critical_safety: guide.safety_notes.slice(0, 2),
        stop_signals: guide.stop_signals,
      };
    case "setup":
      return { setup: guide.setup, start_position: guide.start_position };
    case "safety":
      return {
        common_mistakes: guide.common_mistakes,
        finish_and_exit: guide.finish_and_exit,
        safety_notes: guide.safety_notes,
        stop_signals: guide.stop_signals,
      };
    case "full":
      return {
        summary: guide.summary,
        target_areas: guide.target_areas,
        setup: guide.setup,
        start_position: guide.start_position,
        movement: guide.movement,
        common_mistakes: guide.common_mistakes,
        finish_and_exit: guide.finish_and_exit,
        quick_steps: guide.quick_steps,
        safety_notes: guide.safety_notes,
        stop_signals: guide.stop_signals,
      };
  }
}

function equipmentName(equipment: Equipment): string {
  return equipment.names["zh-CN"][0] ?? equipment.id;
}

function bestFuzzy(input: string, aliases: string[]): { matched: string; score: number } {
  let best = { matched: aliases[0] ?? "", score: 0 };
  for (const alias of aliases) {
    const score = diceCoefficient(input, alias);
    if (score > best.score) best = { matched: alias, score };
  }
  return best;
}

function featureSimilarity(left: string, right: string): number {
  const dice = diceCoefficient(left, right);
  const leftTokens = new Set(tokenize(left));
  const rightTokens = new Set(tokenize(right));
  if (leftTokens.size === 0 || rightTokens.size === 0) return dice;
  const common = [...leftTokens].filter((token) => rightTokens.has(token)).length;
  const containment = common / Math.min(leftTokens.size, rightTokens.size);
  return Math.max(dice, containment * 0.8);
}

function phraseAppears(text: string, phrase: string): boolean {
  const normalizedText = normalizeText(text);
  const normalizedPhrase = normalizeText(phrase);
  if (!normalizedPhrase) return false;
  if (/^[a-z0-9 ]+$/.test(normalizedPhrase)) {
    const escaped = normalizedPhrase.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    return new RegExp(`(^|[^a-z0-9])${escaped}([^a-z0-9]|$)`, "i").test(normalizedText);
  }
  return compactText(text).includes(compactText(phrase));
}

function isSafeSubstringAlias(alias: string): boolean {
  const compact = compactText(alias);
  if (/[\u4e00-\u9fff]/.test(alias)) return compact.length >= 2;
  return compact.length >= 4;
}

function clampInteger(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, Math.trunc(value)));
}

export function createService(dataDir?: string): EquipmentService {
  const store = dataDir ? EquipmentStore.load({ dataDir }) : EquipmentStore.load();
  return new EquipmentService(store);
}
