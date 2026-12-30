import { readFileSync } from "node:fs";
import type { Reference } from "../core/types.js";

const input = process.argv[2] ?? "data/references.specific.json";
const root = JSON.parse(readFileSync(input, "utf8")) as { references: Reference[] };
const timeoutMs = 20_000;
let accessible = 0;
let failed = 0;

for (const reference of root.references.filter((item) => !item.is_search_entry)) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(reference.url, {
      redirect: "follow",
      signal: controller.signal,
      headers: {
        "user-agent": "Mozilla/5.0 (compatible; GymAssistantReferenceCheck/0.1)",
        range: "bytes=0-4095",
      },
    });
    const contentType = response.headers.get("content-type") ?? "unknown";
    const ok = response.status >= 200 && response.status < 400;
    if (ok) accessible += 1;
    else failed += 1;
    console.log(JSON.stringify({ id: reference.id, status: response.status, final_url: response.url, content_type: contentType, ok }));
  } catch (error) {
    failed += 1;
    console.log(JSON.stringify({ id: reference.id, ok: false, error: error instanceof Error ? error.message : String(error) }));
  } finally {
    clearTimeout(timer);
  }
}

console.log(JSON.stringify({ input, total: accessible + failed, accessible, failed }));
if (failed > 0) process.exitCode = 1;
