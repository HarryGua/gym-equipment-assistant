import { EquipmentStore } from "../core/store.js";

try {
  const store = EquipmentStore.load();
  const summary = {
    valid: true,
    equipment: store.equipment.length,
    guides: store.guides.length,
    full_guides: store.guides.filter((guide) => guide.detail_level === "full").length,
    references: store.references.length,
    verified_specific_references: store.references.filter((reference) => reference.verified && !reference.is_search_entry).length,
  };
  console.log(JSON.stringify(summary, null, 2));
} catch (error) {
  console.error(error instanceof Error ? error.message : String(error));
  if (typeof error === "object" && error !== null && "details" in error) {
    console.error(JSON.stringify(error.details, null, 2));
  }
  process.exitCode = 1;
}
