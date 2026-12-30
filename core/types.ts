export type Locale = "zh-CN" | "en";
export type GuideMode = "full" | "quick" | "setup" | "safety";
export type GuideDetailLevel = "full" | "basic";

export interface LocalizedNames {
  "zh-CN": string[];
  en: string[];
}

export interface Equipment {
  id: string;
  names: LocalizedNames;
  ocr_keywords: string[];
  visual_features: string[];
  confusable_with: string[];
  guide_id: string | null;
  detail_level: GuideDetailLevel;
  category: "fixed_strength" | "cable" | "free_weight" | "rack" | "cardio" | "accessory";
  summary?: string;
}

export interface Mistake {
  mistake: string;
  correction: string;
}

export interface Guide {
  id: string;
  equipment_id: string;
  level: "beginner";
  detail_level: GuideDetailLevel;
  summary: string;
  target_areas: string[];
  setup: string[];
  start_position: string[];
  movement: string[];
  common_mistakes: Mistake[];
  finish_and_exit: string[];
  quick_steps: string[];
  safety_notes: string[];
  stop_signals: string[];
  reference_ids: string[];
  source_ids: string[];
  content_origin: string;
  reviewer?: string | null;
  reviewed_at?: string | null;
  status: "draft" | "reviewed" | "verified";
  version: string;
  updated_at: string;
}

export interface Reference {
  id: string;
  equipment_id: string | null;
  type: "video" | "manual" | "web" | "search";
  platform: "bilibili" | "youtube" | "web" | "manufacturer" | "other";
  title: string;
  creator?: string;
  url: string;
  language: string;
  covers: string[];
  timestamp?: string;
  verified: boolean;
  verified_at?: string | null;
  http_status?: number | null;
  is_search_entry: boolean;
  notes?: string;
}

export interface Database {
  equipment: Equipment[];
  guides: Guide[];
  references: Reference[];
}

export interface ResolveEquipmentInput {
  name?: string;
  brand?: string;
  model?: string;
  ocr_text?: string;
  visual_features?: string[];
  limit?: number;
}

export interface MatchEvidence {
  kind: "exact_alias" | "ocr" | "visual" | "fuzzy" | "confusable";
  matched: string;
  detail: string;
}

export interface EquipmentCandidate {
  equipment_id: string;
  canonical_name: string;
  aliases: string[];
  guide_id: string | null;
  detail_level: GuideDetailLevel;
  match_score: number;
  score_kind: "lexical_relevance_not_probability";
  evidence: MatchEvidence[];
}

export interface ResolveEquipmentResult {
  status: "matched" | "needs_confirmation" | "needs_more_evidence";
  query_received: Omit<ResolveEquipmentInput, "limit">;
  candidates: EquipmentCandidate[];
  needs_user_confirmation: boolean;
  suggested_photos: string[];
  notice: string;
}

export interface GetGuideInput {
  equipment_id: string;
  mode?: GuideMode;
  locale?: Locale;
}

export interface FindReferencesInput {
  equipment_id?: string;
  language?: string;
  type?: Reference["type"];
  verified_only?: boolean;
  include_search_entries?: boolean;
  limit?: number;
}
