import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";

const expectedTools = ["find_references", "get_equipment_guide", "resolve_equipment"];

const stdio = new Client({ name: "transport-check", version: "1.0.0" });
const stdioTransport = new StdioClientTransport({
  command: process.execPath,
  args: ["dist/src/mcp-server.js"],
  cwd: process.cwd(),
  env: { ...process.env, GYM_DATA_DIR: `${process.cwd()}/data` },
  stderr: "pipe",
});
let stdioErrors = "";
stdioTransport.stderr?.on("data", (chunk: Buffer) => { stdioErrors += chunk.toString(); });
await stdio.connect(stdioTransport);
const stdioTools = await stdio.listTools();
assertTools(stdioTools.tools.map((tool) => tool.name));
const stdioResult = await stdio.callTool({
  name: "resolve_equipment",
  arguments: { ocr_text: "LEG PRESS" },
});
const stdioPayload = stdioResult.structuredContent as { candidates: Array<{ equipment_id: string }> };
if (stdioPayload.candidates[0]?.equipment_id !== "leg_press") throw new Error("stdio resolve failed");
await stdio.close();
console.log(JSON.stringify({ transport: "stdio", ok: true, tools: expectedTools }));
if (stdioErrors.trim()) console.error(stdioErrors);

const url = process.env.MCP_TEST_URL;
if (url) {
  const http = new Client({ name: "transport-check-http", version: "1.0.0" });
  const headers: Record<string, string> = {};
  if (process.env.MCP_TEST_TOKEN) headers.authorization = `Bearer ${process.env.MCP_TEST_TOKEN}`;
  const httpTransport = new StreamableHTTPClientTransport(new URL(url), {
    requestInit: { headers },
  });
  await http.connect(httpTransport);
  const httpTools = await http.listTools();
  assertTools(httpTools.tools.map((tool) => tool.name));
  const httpResult = await http.callTool({
    name: "get_equipment_guide",
    arguments: { equipment_id: "lat_pulldown", mode: "quick", locale: "zh-CN" },
  });
  const payload = httpResult.structuredContent as { content: { quick_steps: string[] } };
  if (payload.content.quick_steps.length !== 5) throw new Error("HTTP guide failed");
  await http.close();
  console.log(JSON.stringify({ transport: "streamable-http", url, ok: true, tools: expectedTools }));
}

function assertTools(actual: string[]): void {
  const sorted = [...actual].sort();
  if (JSON.stringify(sorted) !== JSON.stringify([...expectedTools].sort())) {
    throw new Error(`Unexpected tools: ${JSON.stringify(actual)}`);
  }
}
