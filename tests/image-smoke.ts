import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { parseArgs } from "node:util";
import { resolve } from "node:path";
import { EquipmentService } from "../core/service.js";
import type { ResolveEquipmentInput } from "../core/types.js";

interface ImageCase {
  id: string;
  image: string;
  expected_equipment_ids: string[];
  accept_top3?: boolean;
  observation?: ResolveEquipmentInput;
  vision_observation?: string;
  review_notes?: string;
}

interface ImageSource {
  id?: string;
  file?: string;
  path?: string;
  sha256?: string;
  expected_equipment_ids?: string[];
}

const { values } = parseArgs({
  args: process.argv.slice(2),
  options: {
    cases: { type: "string", default: "tests/image-cases.json" },
    limit: { type: "string", default: "3" },
    report: { type: "string", default: "tests/image-results.json" },
    guideFlow: { type: "boolean", default: false },
  },
});

const casePath = existsSync(values.cases) ? values.cases : "tests/image-cases.example.json";
if (!existsSync(casePath)) fail(`找不到用例文件：${casePath}`);
const parsed = JSON.parse(readFileSync(casePath, "utf8")) as { cases: ImageCase[] };
const limit = Number(values.limit);
if (!Number.isInteger(limit) || limit < 1) fail("--limit 必须是正整数");
const cases = parsed.cases.slice(0, limit);
if (cases.length === 0) fail("用例文件没有 cases");

const sources = readImageSources();
const service = new EquipmentService((await import("../core/store.js")).EquipmentStore.load());
const results = [];
let passed = 0;

for (const testCase of cases) {
  const imagePath = resolve(testCase.image);
  if (!existsSync(imagePath)) {
    results.push({ id: testCase.id, image: testCase.image, passed: false, error: "image_not_found" });
    continue;
  }
  const bytes = readFileSync(imagePath);
  const sha256 = createHash("sha256").update(bytes).digest("hex");
  const source = sources.find((item) => sameImage(item, testCase.image) || item.id === testCase.id);
  const sourceFound = source !== undefined;
  const hashMatches = source?.sha256 ? source.sha256.toLowerCase() === sha256 : false;
  const observation = sanitizeObservation(testCase);
  const resolution = service.resolveEquipment({ ...observation, limit: 3 });
  const candidateIds = resolution.candidates.map((candidate) => candidate.equipment_id);
  const acceptedIds = testCase.expected_equipment_ids;
  const hitAt1 = candidateIds[0] !== undefined && acceptedIds.includes(candidateIds[0]);
  const hitAt3 = candidateIds.slice(0, 3).some((id) => acceptedIds.includes(id));
  const passedCase = hashMatches && (testCase.accept_top3 === false ? hitAt1 : hitAt3);
  if (passedCase) passed += 1;
  const selectedExpected = acceptedIds.find((id) => candidateIds.includes(id)) ?? acceptedIds[0];
  let guideFlow: unknown = null;
  if (values.guideFlow && selectedExpected) {
    const guide = service.getEquipmentGuide({ equipment_id: selectedExpected, mode: "quick", locale: "zh-CN" });
    const references = service.findReferences({ equipment_id: selectedExpected, include_search_entries: true, limit: 30 });
    guideFlow = {
      selected_equipment_id: selectedExpected,
      selection: hitAt3 ? "expected_present_in_candidates" : "manual_correction_after_candidate_miss",
      quick_step_count: (guide.content as { quick_steps: string[] }).quick_steps.length,
      guide_status: guide.content_status.status,
      reference_count: references.returned,
      verified_specific_count: references.verified_specific_count,
      first_reference_url: references.references.find((reference) => !reference.is_search_entry)?.url ?? null,
    };
  }
  results.push({
    id: testCase.id,
    image: testCase.image,
    sha256,
    source_found: sourceFound,
    source_hash_verified: hashMatches,
    expected_equipment_ids: acceptedIds,
    observation_used: observation,
    status: resolution.status,
    candidate_ids: candidateIds,
    hit_at_1: hitAt1,
    hit_at_3: hitAt3,
    needs_user_confirmation: resolution.needs_user_confirmation,
    passed: passedCase,
    ...(guideFlow ? { guide_flow: guideFlow } : {}),
    review_notes: testCase.review_notes ?? "",
  });
}

const report = {
  schema_version: "1.0.0",
  run_at: new Date().toISOString(),
  case_file: casePath,
  metric: "top3 by default; expected labels never included in resolver input; lexical retrieval only, not standalone image recognition",
  guide_flow: values.guideFlow ? "after resolution only; expected ID may be used as explicit manual correction and is reported separately" : "not_run",
  total: results.length,
  passed,
  failed: results.length - passed,
  results,
};
mkdirSync("tests", { recursive: true });
writeFileSync(values.report, `${JSON.stringify(report, null, 2)}\n`, "utf8");
console.log(JSON.stringify(report, null, 2));
if (passed !== results.length) process.exitCode = 1;

function sanitizeObservation(testCase: ImageCase): ResolveEquipmentInput {
  if (testCase.observation) {
    return {
      ...(testCase.observation.name ? { name: testCase.observation.name } : {}),
      ...(testCase.observation.brand ? { brand: testCase.observation.brand } : {}),
      ...(testCase.observation.model ? { model: testCase.observation.model } : {}),
      ...(testCase.observation.ocr_text ? { ocr_text: testCase.observation.ocr_text } : {}),
      ...(testCase.observation.visual_features?.length ? { visual_features: testCase.observation.visual_features } : {}),
    };
  }
  const prose = testCase.vision_observation?.trim();
  if (!prose) return {};
  const fields: ResolveEquipmentInput = {};
  const name = prose.match(/(?:名称|器械名|name)\s*[:：]\s*([^\n;；]+)/i)?.[1]?.trim();
  const ocr = prose.match(/(?:OCR|铭牌|ocr_text)\s*[:：]\s*([^\n]+)/i)?.[1]?.trim();
  if (name) fields.name = name;
  if (ocr) fields.ocr_text = ocr;
  const features = prose.match(/(?:外观|特征|visual_features)\s*[:：]\s*([^\n]+)/i)?.[1];
  if (features) fields.visual_features = features.split(/[;；]/).map((item) => item.trim()).filter(Boolean);
  if (!name && !ocr && !features) fields.visual_features = [prose];
  return fields;
}

function readImageSources(): ImageSource[] {
  if (!existsSync("tests/image-sources.json")) return [];
  const data = JSON.parse(readFileSync("tests/image-sources.json", "utf8")) as { images?: ImageSource[]; sources?: ImageSource[] };
  return data.images ?? data.sources ?? [];
}

function sameImage(source: ImageSource, image: string): boolean {
  const candidate = source.file ?? source.path;
  if (!candidate) return false;
  return resolve(candidate) === resolve(image) || candidate.replaceAll("\\", "/").endsWith(image.replaceAll("\\", "/"));
}

function fail(message: string): never {
  console.error(JSON.stringify({ error: "IMAGE_CASE_ERROR", message }));
  process.exit(1);
}
