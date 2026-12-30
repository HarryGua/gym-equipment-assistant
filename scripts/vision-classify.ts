import { readFileSync, writeFileSync } from "node:fs";
import { parseArgs } from "node:util";
import { env, pipeline, type ZeroShotImageClassificationOutput } from "@huggingface/transformers";
import { EquipmentStore } from "../core/store.js";

const { values } = parseArgs({
  args: process.argv.slice(2),
  options: {
    images: { type: "string", multiple: true },
    limit: { type: "string", default: "3" },
    model: { type: "string", default: "Xenova/clip-vit-base-patch32" },
    output: { type: "string", default: "tests/vision-results.json" },
    cases: { type: "string", default: "tests/image-cases.actual.json" },
  },
});

const store = EquipmentStore.load();
const labelToId = new Map<string, string>();
const labels = store.equipment.map((equipment) => {
  const label = equipment.names.en[0] ?? equipment.id;
  labelToId.set(label, equipment.id);
  return label;
});

const sources = readSources();
let images = values.images?.flatMap((value) => value.split(/[,;]/).map((item) => item.trim()).filter(Boolean))
  ?? sources.map((source) => source.file).filter((file): file is string => Boolean(file));
images = images.slice(0, Number(values.limit));
if (images.length === 0) throw new Error("No images supplied and no image sources found.");

env.cacheDir = ".models/transformers";
env.allowLocalModels = true;
env.allowRemoteModels = true;
env.remoteHost = process.env.HF_ENDPOINT ?? "https://huggingface.co";

console.error(`Loading ${values.model}; first run may download model files...`);
const classifier = await pipeline("zero-shot-image-classification", values.model, { dtype: "q8" });
const results = [];
const cases = [];

for (const image of images) {
  const output = await classifier(image, labels) as ZeroShotImageClassificationOutput;
  const top = output.slice(0, 5).map((item) => ({
    equipment_id: labelToId.get(item.label),
    label: item.label,
    score: item.score,
  }));
  const top1 = top[0];
  const source = sources.find((item) => item.file === image || item.file?.endsWith(image));
  results.push({ image, expected_equipment_ids: source?.expected_equipment_ids ?? [], top });
  cases.push({
    id: source?.id ?? image.replace(/^.*[\\/]/, ""),
    image,
    expected_equipment_ids: source?.expected_equipment_ids ?? [],
    accept_top3: true,
    observation: { name: top1?.label ?? "" },
    vision_model: values.model,
    vision_top5: top,
    review_notes: "observation.name 来自本地 CLIP top-1，不是人工看图，也不是来源标题。",
  });
  console.log(JSON.stringify({ image, top3: top.slice(0, 3) }));
}

writeFileSync(values.output, `${JSON.stringify({
  model: values.model,
  method: "zero-shot image classification over all equipment English labels; softmax scores are model scores, not resolver match_score",
  results,
}, null, 2)}\n`, "utf8");
writeFileSync(values.cases, `${JSON.stringify({ schema_version: "1.0.0", cases }, null, 2)}\n`, "utf8");
await classifier.dispose();

function readSources(): Array<{ id?: string; file?: string; expected_equipment_ids?: string[] }> {
  try {
    const data = JSON.parse(readFileSync("tests/image-sources.json", "utf8")) as { images?: Array<{ id: string; file: string; expected_equipment_ids: string[] }> };
    return data.images ?? [];
  } catch {
    return [];
  }
}
