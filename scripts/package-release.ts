import { existsSync, mkdirSync, readFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const packageJson = JSON.parse(readFileSync(`${root}package.json`, "utf8")) as { version: string };
const archiveName = `gym-equipment-assistant-${packageJson.version}.tar.gz`;
const relativeArchive = `release/${archiveName}`;

mkdirSync(`${root}release`, { recursive: true });

const args = [
  "-czf", relativeArchive,
  "--exclude=tests/images",
  "--exclude=tests/image-results.json",
  "--exclude=tests/image-cases.actual.json",
  "--exclude=tests/vision-results.json",
  "--exclude=docs/image-smoke-2026-12-30.json",
  "--exclude=docs/vision-results-2026-12-30.json",
  "package.json", "package-lock.json", "tsconfig.json", "Dockerfile", ".dockerignore",
  "README.md", "INSTALL.md", "AGENTS.md", "LICENSE", "NOTICE", "DATA-LICENSE.md",
  "core", "src", "schemas", "data", "scripts", "deploy", "LICENSES", "docs", "configs", "tests",
  "dsh-bundle/package.json", "dsh-bundle/cordis.patch.template.yml", "dsh-bundle/locale",
  "dsh-bundle/docs", "dsh-bundle/icon.svg",
  "skill/gym-equipment-assistant",
];
const result = spawnSync("tar", args, { stdio: "inherit", cwd: root });
if (result.error) throw result.error;
if (result.status !== 0) process.exit(result.status ?? 1);
if (!existsSync(`${root}${relativeArchive}`)) throw new Error("Archive was not created");
console.log(`Created release/${archiveName}`);
