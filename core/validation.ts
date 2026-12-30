import { existsSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { Ajv2020, type ErrorObject } from "ajv/dist/2020.js";
import type { Equipment, Guide, Reference } from "./types.js";

const require = createRequire(import.meta.url);
const addFormats = require("ajv-formats") as (ajv: Ajv2020) => void;
const schemaFiles = ["equipment", "guides", "references"] as const;

export function validateJsonSchemas(dataDir: string, schemaDir: string): string[] {
  const ajv = new Ajv2020({ allErrors: true, strict: false });
  addFormats(ajv);
  const issues: string[] = [];

  for (const name of schemaFiles) {
    const schema = JSON.parse(readFileSync(`${schemaDir}/${name}.schema.json`, "utf8")) as object;
    const data = JSON.parse(readFileSync(`${dataDir}/${name}.json`, "utf8")) as unknown;
    const validate = ajv.compile(schema);
    if (!validate(data)) {
      for (const error of validate.errors ?? []) {
        issues.push(`${name}${formatError(error)}`);
      }
    }
  }
  return issues;
}

function formatError(error: ErrorObject): string {
  return ` ${error.instancePath || "/"} ${error.message ?? "invalid"}${JSON.stringify(error.params)}`;
}

export function validateRelations(equipment: Equipment[], guides: Guide[], references: Reference[]): string[] {
  const issues: string[] = [];
  const equipmentIds = new Set<string>();
  const guideIds = new Set<string>();
  const referenceIds = new Set<string>();

  for (const item of equipment) {
    if (equipmentIds.has(item.id)) issues.push(`equipment: duplicate id ${item.id}`);
    equipmentIds.add(item.id);
    for (const other of item.confusable_with) {
      if (!equipmentIds.has(other) && !equipment.some((candidate) => candidate.id === other)) {
        issues.push(`equipment ${item.id}: unknown confusable_with ${other}`);
      }
    }
  }

  for (const guide of guides) {
    if (guideIds.has(guide.id)) issues.push(`guides: duplicate id ${guide.id}`);
    guideIds.add(guide.id);
    if (!equipmentIds.has(guide.equipment_id)) issues.push(`guide ${guide.id}: unknown equipment_id ${guide.equipment_id}`);
    if (guide.detail_level === "full") {
      if (guide.setup.length < 4 || guide.common_mistakes.length < 3 || guide.quick_steps.length !== 5) {
        issues.push(`full guide ${guide.id}: insufficient required content`);
      }
    }
  }

  for (const item of equipment) {
    const guide = guides.find((candidate) => candidate.equipment_id === item.id);
    if (!guide) {
      issues.push(`equipment ${item.id}: missing guide`);
      continue;
    }
    if (item.guide_id !== guide.id) issues.push(`equipment ${item.id}: guide_id does not match ${guide.id}`);
    if (item.detail_level !== guide.detail_level) issues.push(`equipment ${item.id}: detail_level mismatch`);
  }

  for (const reference of references) {
    if (referenceIds.has(reference.id)) issues.push(`references: duplicate id ${reference.id}`);
    referenceIds.add(reference.id);
    if (reference.equipment_id !== null && !equipmentIds.has(reference.equipment_id)) {
      issues.push(`reference ${reference.id}: unknown equipment_id ${reference.equipment_id}`);
    }
    if (reference.verified && reference.is_search_entry) {
      issues.push(`reference ${reference.id}: search entry cannot be verified`);
    }
    if (reference.verified && !reference.verified_at) {
      issues.push(`reference ${reference.id}: verified_at required`);
    }
  }

  for (const guide of guides) {
    for (const id of guide.reference_ids) {
      if (!referenceIds.has(id)) issues.push(`guide ${guide.id}: unknown reference_id ${id}`);
    }
  }

  return issues;
}

export function defaultDirectories(): { dataDir: string; schemaDir: string } {
  const moduleDir = fileURLToPath(new URL(".", import.meta.url));
  const candidates = [
    `${moduleDir}../data`,
    `${moduleDir}../../data`,
  ];
  const dataDir = process.env.GYM_DATA_DIR ?? candidates.find((candidate) => existsSync(`${candidate}/equipment.json`)) ?? candidates[0]!;
  const schemaDir = process.env.GYM_SCHEMA_DIR ?? (existsSync(`${dataDir}/../schemas`) ? `${dataDir}/../schemas` : `${moduleDir}../schemas`);
  return { dataDir, schemaDir };
}
