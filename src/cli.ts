#!/usr/bin/env node
import { parseArgs } from "node:util";
import { createService } from "../core/service.js";
import { ToolError } from "../core/errors.js";
import type { FindReferencesInput, GetGuideInput, ResolveEquipmentInput } from "../core/types.js";

const { values, positionals } = parseArgs({
  args: process.argv.slice(2),
  allowPositionals: true,
  options: {
    json: { type: "string" },
    name: { type: "string" },
    ocr: { type: "string" },
    features: { type: "string", multiple: true },
    mode: { type: "string", default: "full" },
    locale: { type: "string", default: "zh-CN" },
    language: { type: "string" },
    type: { type: "string" },
    verifiedOnly: { type: "boolean", default: false },
    specificOnly: { type: "boolean", default: false },
    searchEntries: { type: "boolean", default: true },
    limit: { type: "string" },
    dataDir: { type: "string" },
  },
});

const [command, positionalQueryOrId, ...remainingPositionals] = positionals;
const featureValues = values.features?.flatMap((value) => value.split(/[,，;；]/).map((item) => item.trim()).filter(Boolean));
const service = createService(values.dataDir);

try {
  if (remainingPositionals.length > 0 && featureValues?.length) {
    throw new ToolError("AMBIGUOUS_FEATURE_ARGS", "多个外观特征请分别重复 --features，或用逗号分隔，也可改用 --json；不能把多余位置参数自动当作名称。");
  }
  if (command === "resolve") {
    const input = readJson<ResolveEquipmentInput>(values.json) ?? {
      ...(values.name ? { name: values.name } : {}),
      ...(!values.name && positionalQueryOrId ? { name: [positionalQueryOrId, ...remainingPositionals].join(" ") } : {}),
      ...(values.ocr ? { ocr_text: values.ocr } : {}),
      ...(featureValues?.length ? { visual_features: featureValues } : {}),
      ...(values.limit ? { limit: Number(values.limit) } : {}),
    };
    output(service.resolveEquipment(input));
  } else if (command === "guide") {
    const equipmentId = positionalQueryOrId;
    if (!equipmentId) throw new ToolError("MISSING_EQUIPMENT_ID", "用法：npm run cli -- guide <equipment_id> [--mode full|quick|setup|safety]");
    const input = readJson<GetGuideInput>(values.json) ?? {
      equipment_id: equipmentId,
      mode: values.mode as GetGuideInput["mode"],
      locale: values.locale as GetGuideInput["locale"],
    };
    output(service.getEquipmentGuide(input));
  } else if (command === "references") {
    const input = readJson<FindReferencesInput>(values.json) ?? {
      ...(positionalQueryOrId ? { equipment_id: positionalQueryOrId } : {}),
      ...(values.language ? { language: values.language } : {}),
      ...(values.type ? { type: values.type as FindReferencesInput["type"] } : {}),
      verified_only: values.verifiedOnly,
      include_search_entries: values.specificOnly ? false : values.searchEntries,
      ...(values.limit ? { limit: Number(values.limit) } : {}),
    };
    output(service.findReferences(input));
  } else if (command === "list") {
    output(service.storeSummary());
  } else {
    printUsage();
    process.exitCode = 2;
  }
} catch (error) {
  const payload = error instanceof ToolError
    ? { error: error.code, message: error.message, details: error.details }
    : { error: "CLI_ERROR", message: error instanceof Error ? error.message : String(error) };
  console.error(JSON.stringify(payload, null, 2));
  process.exitCode = 1;
}

function output(value: unknown): void {
  console.log(JSON.stringify(value, null, 2));
}

function readJson<T>(value: string | undefined): T | undefined {
  if (!value) return undefined;
  return JSON.parse(value) as T;
}

function printUsage(): void {
  console.log(`健身器械助手 CLI

  npm run cli -- resolve "高位下拉"
  npm run cli -- resolve --json '{"name":"高位下拉"}'
  node dist/src/cli.js resolve --ocr "LEG PRESS" --features "宽大踏板,斜置座椅"
  node dist/src/cli.js resolve --ocr "LEG PRESS" --features "宽大踏板,斜置座椅"
  npm run cli -- guide leg_press --mode quick
  npm run cli -- references leg_press --language zh-CN
  npm run cli -- references --verifiedOnly
  node dist/src/cli.js references leg_press --specificOnly
  npm run cli -- list

也可使用 --json '{"name":"..."}' 传入完整工具参数。`);
}
