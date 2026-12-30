import assert from "node:assert/strict";
import { test } from "node:test";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { createMcpServer } from "../src/create-server.js";

test("MCP exposes exactly three tools and supports the full query flow", async () => {
  const server = createMcpServer();
  const client = new Client({ name: "gym-test-client", version: "1.0.0" });
  const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();
  await Promise.all([client.connect(clientTransport), server.connect(serverTransport)]);

  try {
    const tools = await client.listTools();
    assert.deepEqual(tools.tools.map((tool) => tool.name).sort(), [
      "find_references",
      "get_equipment_guide",
      "resolve_equipment",
    ]);

    const resolved = await client.callTool({
      name: "resolve_equipment",
      arguments: { name: "高位下拉" },
    });
    assert.equal(resolved.isError, undefined);
    const structured = resolved.structuredContent as { candidates: Array<{ equipment_id: string }> };
    assert.equal(structured.candidates[0]?.equipment_id, "lat_pulldown");

    const guide = await client.callTool({
      name: "get_equipment_guide",
      arguments: { equipment_id: "lat_pulldown", mode: "quick", locale: "zh-CN" },
    });
    assert.equal(guide.isError, undefined);
    const guideContent = guide.structuredContent as { content: { quick_steps: string[] } };
    assert.equal(guideContent.content.quick_steps.length, 5);

    const references = await client.callTool({
      name: "find_references",
      arguments: { equipment_id: "lat_pulldown", language: "zh-CN" },
    });
    assert.equal(references.isError, undefined);
    const referenceResult = references.structuredContent as { returned: number };
    assert.ok(referenceResult.returned >= 1);

    const invalid = await client.callTool({
      name: "get_equipment_guide",
      arguments: { equipment_id: "bad_id" },
    });
    assert.equal(invalid.isError, true);
    const error = invalid.structuredContent as { error: string };
    assert.equal(error.error, "EQUIPMENT_NOT_FOUND");
  } finally {
    await Promise.all([client.close(), server.close()]);
  }
});
