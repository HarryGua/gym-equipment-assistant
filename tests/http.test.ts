import assert from "node:assert/strict";
import type { AddressInfo } from "node:net";
import type { Server } from "node:http";
import { connect } from "node:net";
import { test } from "node:test";
import { createService } from "../core/service.js";
import { createHttpServer, type HttpServerConfig } from "../src/http-server.js";

const service = createService();

test("public REST API and OpenAPI work with a bearer token", async () => {
  await withServer({ authToken: "test-token", allowAnonymousReadonly: false, rateLimitPerMinute: 100 }, async (base) => {
    const unauthorized = await fetch(`${base}/v1/equipment`);
    assert.equal(unauthorized.status, 401);

    const headers = { authorization: "Bearer test-token", "content-type": "application/json" };
    const openapiResponse = await fetch(`${base}/openapi.json`);
    assert.equal(openapiResponse.status, 200);
    const openapi = await openapiResponse.json() as { openapi: string; paths: Record<string, unknown> };
    assert.equal(openapi.openapi, "3.1.0");
    assert.ok(openapi.paths["/v1/tools/resolve_equipment"]);
    assert.equal(openapiResponse.headers.get("access-control-allow-origin"), "*");

    const listResponse = await fetch(`${base}/v1/equipment`, { headers });
    assert.equal(listResponse.status, 200);
    const list = await listResponse.json() as { count: number };
    assert.equal(list.count, 43);

    const resolveResponse = await post(`${base}/v1/tools/resolve_equipment`, { name: "龙门架" }, headers);
    assert.equal(resolveResponse.status, 200);
    const resolved = await resolveResponse.json() as { candidates: Array<{ equipment_id: string }> };
    assert.equal(resolved.candidates[0]?.equipment_id, "cable_crossover");

    const guideResponse = await post(`${base}/v1/tools/get_equipment_guide`, {
      equipment_id: "cable_crossover", mode: "quick", locale: "zh-CN",
    }, headers);
    assert.equal(guideResponse.status, 200);
    const guide = await guideResponse.json() as { content: { quick_steps: string[] } };
    assert.equal(guide.content.quick_steps.length, 5);

    const referencesResponse = await post(`${base}/v1/tools/find_references`, {
      equipment_id: "leg_press", include_search_entries: false,
    }, headers);
    assert.equal(referencesResponse.status, 200);
    const references = await referencesResponse.json() as { returned: number; references: Array<{ verified: boolean }> };
    assert.ok(references.returned >= 1);
    assert.ok(references.references.every((reference) => reference.verified));

    const invalidInput = await post(`${base}/v1/tools/resolve_equipment`, { limit: 99 }, headers);
    assert.equal(invalidInput.status, 400);
    const invalidPayload = await invalidInput.json() as { error: string };
    assert.equal(invalidPayload.error, "INVALID_INPUT");

    const unknownEquipment = await post(`${base}/v1/tools/get_equipment_guide`, {
      equipment_id: "missing", mode: "quick",
    }, headers);
    assert.equal(unknownEquipment.status, 404);

    const wrongMethod = await fetch(`${base}/v1/tools/resolve_equipment`, { headers });
    assert.equal(wrongMethod.status, 405);

    const health = await fetch(`${base}/health`);
    assert.equal(health.status, 200);
  });
});

test("anonymous readonly mode works only when explicitly enabled", async () => {
  await withServer({ allowAnonymousReadonly: true, rateLimitPerMinute: 100 }, async (base) => {
    const response = await post(`${base}/v1/tools/resolve_equipment`, { ocr_text: "LEG PRESS" });
    assert.equal(response.status, 200);
    const payload = await response.json() as { candidates: Array<{ equipment_id: string }> };
    assert.equal(payload.candidates[0]?.equipment_id, "leg_press");
  });
});

test("rate limiting returns 429 and Retry-After", async () => {
  await withServer({ allowAnonymousReadonly: true, rateLimitPerMinute: 2 }, async (base) => {
    const first = await fetch(`${base}/v1/equipment`);
    const second = await fetch(`${base}/v1/equipment`);
    const third = await fetch(`${base}/v1/equipment`);
    assert.equal(first.status, 200);
    assert.equal(second.status, 200);
    assert.equal(third.status, 429);
    assert.ok(Number(third.headers.get("retry-after")) >= 1);
    assert.equal((await third.json() as { error: string }).error, "rate_limited");
  });
});

test("malformed Host gets a 400 instead of crashing the process", async () => {
  await withServer({ allowAnonymousReadonly: true, rateLimitPerMinute: 100 }, async (base) => {
    const port = Number(new URL(base).port);
    const response = await rawHttpRequest(port, "GET /v1/equipment HTTP/1.1\r\nHost: %\r\nConnection: close\r\n\r\n");
    assert.match(response, /HTTP\/1\.1 400/);
    assert.match(response, /invalid_request_url/);
    const health = await fetch(`${base}/health`);
    assert.equal(health.status, 200);
  });
});

test("trusted proxy rate-limit key follows right-side hop, not spoofed leftmost XFF", async () => {
  await withServer({
    allowAnonymousReadonly: true,
    rateLimitPerMinute: 1,
    trustProxy: true,
    trustProxyHops: 2,
  }, async (base) => {
    const first = await fetch(`${base}/v1/equipment`, {
      headers: { "x-forwarded-for": "1.1.1.1, 2.2.2.2, 3.3.3.3" },
    });
    const second = await fetch(`${base}/v1/equipment`, {
      headers: { "x-forwarded-for": "9.9.9.9, 2.2.2.2, 3.3.3.3" },
    });
    assert.equal(first.status, 200);
    assert.equal(second.status, 429);
  });
});

async function post(url: string, body: unknown, headers: Record<string, string> = {}) {
  return fetch(url, {
    method: "POST",
    headers: { "content-type": "application/json", ...headers },
    body: JSON.stringify(body),
  });
}

async function withServer(
  overrides: Partial<HttpServerConfig>,
  operation: (base: string) => Promise<void>,
): Promise<void> {
  const config: HttpServerConfig = {
    port: 0,
    host: "127.0.0.1",
    allowAnonymousReadonly: false,
    rateLimitPerMinute: 100,
    trustProxy: false,
    trustProxyHops: 1,
    ...overrides,
  };
  const server = createHttpServer(service, config);
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const address = server.address() as AddressInfo;
  try {
    await operation(`http://127.0.0.1:${address.port}`);
  } finally {
    await closeServer(server);
  }
}

function closeServer(server: Server): Promise<void> {
  return new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
}

function rawHttpRequest(port: number, payload: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const socket = connect({ host: "127.0.0.1", port });
    let data = "";
    socket.setEncoding("utf8");
    socket.on("connect", () => socket.write(payload));
    socket.on("data", (chunk: string) => { data += chunk; });
    socket.on("end", () => resolve(data));
    socket.on("error", reject);
  });
}
