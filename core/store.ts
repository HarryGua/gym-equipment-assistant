import { readFileSync } from "node:fs";
import { defaultDirectories, validateJsonSchemas, validateRelations } from "./validation.js";
import { ToolError } from "./errors.js";
import type { Database, Equipment, Guide, Reference } from "./types.js";

interface RawDatabase<T> {
  schema_version: string;
  updated_at: string;
  equipment?: T[];
  guides?: T[];
  references?: T[];
}

export class EquipmentStore {
  readonly equipment: Equipment[];
  readonly guides: Guide[];
  readonly references: Reference[];
  readonly updatedAt: string;

  constructor(database: Database & { updatedAt?: string }, updatedAt = "2026-12-30") {
    this.equipment = database.equipment;
    this.guides = database.guides;
    this.references = database.references;
    this.updatedAt = database.updatedAt ?? updatedAt;
  }

  static load(options: { dataDir?: string; schemaDir?: string; validate?: boolean } = {}): EquipmentStore {
    const defaults = defaultDirectories();
    const dataDir = options.dataDir ?? defaults.dataDir;
    const schemaDir = options.schemaDir ?? defaults.schemaDir;
    if (options.validate !== false) {
      const schemaIssues = validateJsonSchemas(dataDir, schemaDir);
      if (schemaIssues.length > 0) {
        throw new ToolError("DATA_SCHEMA_INVALID", "知识库未通过 JSON Schema 校验", schemaIssues);
      }
    }

    const equipmentFile = JSON.parse(readFileSync(`${dataDir}/equipment.json`, "utf8")) as RawDatabase<Equipment>;
    const guidesFile = JSON.parse(readFileSync(`${dataDir}/guides.json`, "utf8")) as RawDatabase<Guide>;
    const referencesFile = JSON.parse(readFileSync(`${dataDir}/references.json`, "utf8")) as RawDatabase<Reference>;
    const equipment = equipmentFile.equipment ?? [];
    const guides = guidesFile.guides ?? [];
    const references = referencesFile.references ?? [];
    const relationIssues = validateRelations(equipment, guides, references);
    if (relationIssues.length > 0) {
      throw new ToolError("DATA_RELATION_INVALID", "知识库关联校验失败", relationIssues);
    }
    return new EquipmentStore({ equipment, guides, references }, equipmentFile.updated_at);
  }

  getEquipment(equipmentId: string): Equipment {
    const equipment = this.equipment.find((item) => item.id === equipmentId);
    if (!equipment) {
      throw new ToolError("EQUIPMENT_NOT_FOUND", `未收录器械 ID：${equipmentId}`, {
        known_equipment_ids: this.equipment.map((item) => item.id),
      });
    }
    return equipment;
  }

  getGuide(equipmentId: string): Guide {
    const equipment = this.getEquipment(equipmentId);
    const guide = this.guides.find((item) => item.id === equipment.guide_id);
    if (!guide) {
      throw new ToolError("GUIDE_NOT_FOUND", `器械 ${equipmentId} 暂未关联指南`);
    }
    return guide;
  }
}
