import assert from "node:assert/strict";
import { test } from "node:test";
import { EquipmentService } from "../core/service.js";
import { EquipmentStore } from "../core/store.js";
import { ToolError } from "../core/errors.js";
import { validateJsonSchemas } from "../core/validation.js";
import type { GetGuideInput, Reference } from "../core/types.js";

const store = EquipmentStore.load();
const service = new EquipmentService(store);

test("database has the MVP breadth and ten complete guides", () => {
  assert.equal(store.equipment.length, 43);
  assert.ok(store.equipment.length >= 30 && store.equipment.length <= 50);
  assert.equal(store.guides.length, store.equipment.length);
  assert.equal(store.guides.filter((guide) => guide.detail_level === "full").length, 10);
  assert.ok(store.references.length >= store.equipment.length * 3);
  assert.ok(store.references.every((reference) => !reference.is_search_entry || !reference.verified));
});

test("JSON Schema validation accepts all versioned data", () => {
  assert.deepEqual(validateJsonSchemas("data", "schemas"), []);
});

const aliasCases: Array<[string, string]> = [
  ["倒蹬机", "leg_press"],
  ["LEG PRESS MACHINE", "leg_press"],
  ["Lat Pulldown", "lat_pulldown"],
  ["高位下拉", "lat_pulldown"],
  ["坐姿划船", "seated_row"],
  ["坐式推胸训练器", "seated_chest_press"],
  ["史密斯机", "smith_machine"],
  ["龙门架", "cable_crossover"],
  ["腿弯举机", "leg_curl"],
];

for (const [name, expected] of aliasCases) {
  test(`exact name resolves ${name} to ${expected}`, () => {
    const result = service.resolveEquipment({ name });
    assert.equal(result.candidates[0]?.equipment_id, expected);
    assert.equal(result.status, "matched");
    assert.equal(result.needs_user_confirmation, false);
  });
}

test("OCR phrase resolves equipment without a user-provided name", () => {
  const result = service.resolveEquipment({ ocr_text: "MATRIX\nLEG EXTENSION\nMODEL XYZ" });
  assert.equal(result.candidates[0]?.equipment_id, "leg_extension");
  assert.equal(result.candidates[0]?.evidence.some((item) => item.kind === "ocr"), true);
});

test("brand alone does not create unsupported model certainty", () => {
  const result = service.resolveEquipment({ brand: "TECHNOGYM" });
  assert.equal(result.status, "needs_more_evidence");
  assert.deepEqual(result.candidates, []);
  assert.ok(result.suggested_photos.length >= 3);
});

test("weight units in warnings do not identify a weight plate", () => {
  const result = service.resolveEquipment({
    ocr_text: "MODEL XZ WARNING MAX USER WEIGHT 150 KG",
    visual_features: ["座椅", "靠背", "钢线"],
  });
  assert.notEqual(result.candidates[0]?.equipment_id, "weight_plate");
  assert.equal(result.candidates.some((candidate) => candidate.equipment_id === "weight_plate" && candidate.evidence.some((item) => item.kind === "ocr")), false);
});

test("unknown and empty observations ask for evidence rather than guessing", () => {
  const empty = service.resolveEquipment({});
  assert.equal(empty.status, "needs_more_evidence");
  assert.equal(empty.candidates.length, 0);
  const unknown = service.resolveEquipment({ name: "完全不存在的火星器械" });
  assert.equal(unknown.candidates.length, 0);
  assert.match(unknown.notice, /未找到/);
});

test("visual-only ambiguous input remains confirmation-first", () => {
  const result = service.resolveEquipment({
    visual_features: ["坐姿", "钢线", "配重", "把手"],
    limit: 3,
  });
  assert.notEqual(result.status, "matched");
  assert.equal(result.needs_user_confirmation, true);
  assert.ok(result.candidates.length >= 1);
  assert.ok(result.candidates.every((candidate) => candidate.score_kind === "lexical_relevance_not_probability"));
});

test("guide modes return only the requested section plus metadata", () => {
  const quick = service.getEquipmentGuide({ equipment_id: "leg_press", mode: "quick", locale: "zh-CN" });
  const content = quick.content as Record<string, unknown>;
  assert.equal((content.quick_steps as string[]).length, 5);
  assert.equal("setup" in content, false);
  assert.equal(quick.content_status.status, "draft");
  assert.equal(quick.content_status.reviewer, null);

  const setup = service.getEquipmentGuide({ equipment_id: "lat_pulldown", mode: "setup", locale: "zh-CN" });
  assert.ok((setup.content.setup as string[]).length >= 4);
  assert.equal("movement" in setup.content, false);

  const safety = service.getEquipmentGuide({ equipment_id: "cable_crossover", mode: "safety", locale: "zh-CN" });
  assert.ok((safety.content.common_mistakes as unknown[]).length >= 3);
  assert.ok((safety.content.finish_and_exit as string[]).length >= 3);
});

test("English request explicitly reports missing translated guide", () => {
  const result = service.getEquipmentGuide({ equipment_id: "leg_press", mode: "quick", locale: "en" });
  assert.equal(result.content_locale, "zh-CN");
  assert.match(result.localization_notice, /仅有中文/);
  assert.ok(result.equipment.names.en.length > 0);
});

test("invalid equipment ID is a controlled tool error", () => {
  assert.throws(
    () => service.getEquipmentGuide({ equipment_id: "not_a_machine" }),
    (error: unknown) => error instanceof ToolError && error.code === "EQUIPMENT_NOT_FOUND",
  );
  assert.throws(
    () => service.findReferences({ equipment_id: "not_a_machine" }),
    (error: unknown) => error instanceof ToolError && error.code === "EQUIPMENT_NOT_FOUND",
  );
});

test("invalid mode, locale, and reference type fail with controlled errors", () => {
  assert.throws(
    () => service.getEquipmentGuide({ equipment_id: "leg_press", mode: "danger" as GetGuideInput["mode"] }),
    (error: unknown) => error instanceof ToolError && error.code === "INVALID_GUIDE_MODE",
  );
  assert.throws(
    () => service.getEquipmentGuide({ equipment_id: "leg_press", locale: "fr" as GetGuideInput["locale"] }),
    (error: unknown) => error instanceof ToolError && error.code === "INVALID_LOCALE",
  );
  assert.throws(
    () => service.findReferences({ type: "paper" as Reference["type"] }),
    (error: unknown) => error instanceof ToolError && error.code === "INVALID_REFERENCE_TYPE",
  );
});

test("references distinguish search entries and verified sources", () => {
  const result = service.findReferences({ equipment_id: "leg_press", language: "zh-CN" });
  assert.ok(result.references.length >= 1);
  assert.ok(result.references.every((reference) => reference.equipment_id === "leg_press"));
  assert.ok(result.references.every((reference) => reference.language.startsWith("zh")));
  assert.ok(result.references.filter((reference) => reference.is_search_entry).every((reference) => !reference.verified));

  const onlySpecific = service.findReferences({ equipment_id: "leg_press", include_search_entries: false });
  assert.ok(onlySpecific.references.every((reference) => !reference.is_search_entry));
  const verifiedOnly = service.findReferences({ verified_only: true, include_search_entries: false });
  assert.ok(verifiedOnly.references.every((reference) => reference.verified));
});
