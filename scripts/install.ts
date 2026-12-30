import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

interface PackageManifest {
  name: string;
  version: string;
  engines?: { node?: string };
}

const moduleDir = dirname(fileURLToPath(import.meta.url));
const root = findProjectRoot(moduleDir);
const args = new Set(process.argv.slice(2));
const skipBuild = args.has("--skip-build");
const verifyOnly = args.has("--verify-only");

const manifest = JSON.parse(readFileSync(resolve(root, "package.json"), "utf8")) as PackageManifest;
const major = Number(process.versions.node.split(".")[0]);
if (!Number.isInteger(major) || major < 22) {
  fail(`需要 Node.js 22 或更高版本；当前为 ${process.version}。请先安装受支持的 Node.js。`);
}

const entry = resolve(root, "dist/src/mcp-server.js");
const dataDir = resolve(root, "data");
const schemaDir = resolve(root, "schemas");
const outputDir = resolve(root, "dist/install");
const bundleDir = resolve(outputDir, "dsh-bundle");

if (!existsSync(resolve(dataDir, "equipment.json"))) {
  fail(`找不到器械数据：${dataDir}`);
}

if (!verifyOnly) {
  if (!existsSync(resolve(root, "node_modules/@modelcontextprotocol/sdk"))) {
    console.log("[install] 首次运行，安装锁定依赖...");
    runNpm(["ci"]);
  }
  if (!skipBuild) {
    console.log("[install] 编译 TypeScript...");
    runNpm(["run", "build"]);
  }
}

if (!existsSync(entry)) {
  fail(`找不到编译后的 MCP 入口：${entry}。请先运行 npm run build。`);
}

mkdirSync(outputDir, { recursive: true });
mkdirSync(bundleDir, { recursive: true });

const server = {
  command: process.execPath,
  args: [entry],
  cwd: root,
  env: {
    GYM_DATA_DIR: dataDir,
    GYM_SCHEMA_DIR: schemaDir,
  },
};

const mcpConfig = { mcpServers: { gym_equipment: server } };
writeFileSync(resolve(outputDir, "mcp.json"), `${JSON.stringify(mcpConfig, null, 2)}\n`, "utf8");
writeFileSync(resolve(outputDir, "codex.config.toml"), [
  "[mcp_servers.gym_equipment]",
  `command = ${JSON.stringify(server.command)}`,
  `args = ${JSON.stringify(server.args)}`,
  `cwd = ${JSON.stringify(server.cwd)}`,
  `env = { GYM_DATA_DIR = ${JSON.stringify(dataDir)}, GYM_SCHEMA_DIR = ${JSON.stringify(schemaDir)} }`,
  "startup_timeout_sec = 20",
  "tool_timeout_sec = 60",
  "",
].join("\n"), "utf8");

const bundleSource = resolve(root, "dsh-bundle");
for (const file of ["package.json", "icon.svg"]) {
  copyFileSync(resolve(bundleSource, file), resolve(bundleDir, file));
}
copyDirectory(resolve(bundleSource, "locale"), resolve(bundleDir, "locale"));
copyDirectory(resolve(bundleSource, "docs"), resolve(bundleDir, "docs"));

const skillSource = resolve(root, "skill/gym-equipment-assistant");
if (existsSync(resolve(skillSource, "SKILL.md"))) {
  copyDirectory(skillSource, resolve(outputDir, "skills/gym-equipment-assistant"));
}

const patchTemplate = readFileSync(resolve(bundleSource, "cordis.patch.template.yml"), "utf8");
const replacements: Record<string, string> = {
  __NODE_COMMAND__: yamlString(server.command),
  __MCP_ENTRY__: yamlString(entry),
  __PROJECT_ROOT__: yamlString(root),
  __DATA_DIR__: yamlString(dataDir),
  __SCHEMA_DIR__: yamlString(schemaDir),
};
const patch = patchTemplate.replace(/__NODE_COMMAND__|__MCP_ENTRY__|__PROJECT_ROOT__|__DATA_DIR__|__SCHEMA_DIR__/g, (token) => replacements[token] ?? token);
writeFileSync(resolve(bundleDir, "cordis.patch.yml"), patch, "utf8");

const result = {
  ok: true,
  name: manifest.name,
  version: manifest.version,
  node: process.version,
  projectRoot: root,
  mcpEntry: entry,
  dataDir,
  dshBundle: bundleDir,
  mcpConfig: resolve(outputDir, "mcp.json"),
  codexConfig: resolve(outputDir, "codex.config.toml"),
};
writeFileSync(resolve(outputDir, "install-result.json"), `${JSON.stringify(result, null, 2)}\n`, "utf8");
console.log(JSON.stringify(result, null, 2));

if (!verifyOnly) {
  console.log("[install] 验证 stdio MCP 初始化、工具列表和器械查询...");
  const verification = spawnSync(process.execPath, ["--import", "tsx", "scripts/verify-transports.ts"], {
    cwd: root,
    env: { ...process.env, GYM_DATA_DIR: dataDir, GYM_SCHEMA_DIR: schemaDir },
    stdio: "inherit",
  });
  if (verification.error) throw verification.error;
  if (verification.status !== 0) fail("MCP 传输验证失败，请保留上面的错误信息。");
}

console.log(`
安装文件已生成并验证：
- DSH 插件目录：${bundleDir}
- 通用 MCP 配置：${resolve(outputDir, "mcp.json")}
- Codex TOML 配置片段：${resolve(outputDir, "codex.config.toml")}
- 可选技能说明：${resolve(outputDir, "skills/gym-equipment-assistant/SKILL.md")}

DSH：如果当前 AI 提供 plugin_manager/install_bundle 能力，使用上面的 dsh-bundle 绝对路径安装；
否则在 DSH 的“插件”页选择“添加插件”，选择 dsh-bundle 目录。不要手工修改 profile 的 package.json。
其他 MCP 客户端：仅在确认配置文件位置后合并 gym_equipment 配置，不要覆盖已有服务器。
技能目录需按客户端规则单独安装；仅复制文件不代表客户端已发现技能。
安装后如当前会话没有出现 mcp__gym_equipment__* 工具，新开会话或重新启用插件。
`);

function findProjectRoot(start: string): string {
  for (const candidate of [start, resolve(start, ".."), resolve(start, "../..")]) {
    if (existsSync(resolve(candidate, "package.json")) && existsSync(resolve(candidate, "data/equipment.json"))) {
      return candidate;
    }
  }
  fail(`无法从 ${start} 找到项目根目录。`);
}

function runNpm(args: string[]): void {
  const npm = process.platform === "win32" ? "npm.cmd" : "npm";
  const child = spawnSync(npm, args, {
    cwd: root,
    stdio: "inherit",
    env: process.env,
    shell: process.platform === "win32",
  });
  if (child.error) throw child.error;
  if (child.status !== 0) fail(`npm ${args.join(" ")} 失败，退出码 ${child.status ?? "未知"}。`);
}

function yamlString(value: string): string {
  return JSON.stringify(value);
}

function copyDirectory(source: string, destination: string): void {
  mkdirSync(destination, { recursive: true });
  for (const entry of readdirSync(source, { withFileTypes: true })) {
    const sourcePath = resolve(source, entry.name);
    const destinationPath = resolve(destination, entry.name);
    if (entry.isDirectory()) copyDirectory(sourcePath, destinationPath);
    else if (entry.isFile()) copyFileSync(sourcePath, destinationPath);
  }
}

function fail(message: string): never {
  console.error(`[install] ${message}`);
  process.exit(1);
}
