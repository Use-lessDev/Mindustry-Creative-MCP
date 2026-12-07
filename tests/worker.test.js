import test from "node:test";
import assert from "node:assert/strict";
import worker from "../worker.js";

const env = {};
const ctx = { waitUntil() {}, passThroughOnException() {} };

async function rpc(message, headers = {}) {
  const request = new Request("https://example.workers.dev/mcp", {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json", ...headers },
    body: JSON.stringify(message)
  });
  return worker.fetch(request, env, ctx);
}

async function callTool(name, args = {}, headers = {}) {
  const response = await rpc({
    jsonrpc: "2.0",
    id: 2,
    method: "tools/call",
    params: { name, arguments: args }
  }, headers);
  return { response, body: await response.json() };
}

test("health endpoint returns version and MCP tool count", async () => {
  const response = await worker.fetch(new Request("https://example.workers.dev/health"), env, ctx);
  const body = await response.json();
  assert.equal(response.status, 200);
  assert.equal(body.ok, true);
  assert.equal(body.version, "0.3.0");
  assert.equal(body.tools, 10);
});

test("initialize negotiates a supported MCP protocol version", async () => {
  const response = await rpc({
    jsonrpc: "2.0",
    id: 1,
    method: "initialize",
    params: { protocolVersion: "2025-06-18", capabilities: {}, clientInfo: { name: "test", version: "1" } }
  });
  const body = await response.json();
  assert.equal(body.result.protocolVersion, "2025-06-18");
  assert.equal(body.result.serverInfo.name, "mindustry-creative-mcp");
  assert.equal(response.headers.get("MCP-Protocol-Version"), "2025-06-18");
});

test("tools/list publishes the pixel-art and openDAW tools", async () => {
  const response = await rpc({ jsonrpc: "2.0", id: 3, method: "tools/list" });
  const body = await response.json();
  const names = body.result.tools.map(item => item.name);
  assert.ok(names.includes("validate_sprite_grid"));
  assert.ok(names.includes("transform_pixel_grid"));
  assert.ok(names.includes("opendaw_get_api"));
  assert.ok(names.includes("opendaw_run_script"));
});

test("sprite grid validation calculates grid cells", async () => {
  const { response, body } = await callTool("validate_sprite_grid", { width: 64, height: 32, cellSize: 8 });
  const value = JSON.parse(body.result.content[0].text);
  assert.equal(response.status, 200);
  assert.equal(value.valid, true);
  assert.equal(value.columns, 8);
  assert.equal(value.rows, 4);
});

test("sprite sheet layout calculates dimensions including spacing and margin", async () => {
  const { body } = await callTool("create_sprite_sheet_layout", {
    frameCount: 10, columns: 4, cellWidth: 16, cellHeight: 16, spacing: 2, margin: 1
  });
  const value = JSON.parse(body.result.content[0].text);
  assert.equal(value.rows, 3);
  assert.equal(value.sheetWidth, 72);
  assert.equal(value.sheetHeight, 54);
});

test("pixel grid transforms rotate clockwise", async () => {
  const { body } = await callTool("transform_pixel_grid", { grid: ["ab", "cd"], operation: "rotate-90" });
  const value = JSON.parse(body.result.content[0].text);
  assert.deepEqual(value.grid, ["ca", "db"]);
});

test("music blueprint deduplicates requested track roles", async () => {
  const { body } = await callTool("create_music_blueprint", {
    bpm: 150, measures: 8, roles: ["lead", "bass", "lead"]
  });
  const value = JSON.parse(body.result.content[0].text);
  assert.equal(value.tempo.bpm, 150);
  assert.equal(value.length.beats, 32);
  assert.deepEqual(value.tracks.map(track => track.role), ["lead", "bass"]);
  assert.equal(value.daw.status, "blueprint-only");
});

test("openDAW calls fail safely when no Bearer token is configured", async () => {
  const { body } = await callTool("opendaw_get_context", {});
  assert.equal(body.result.isError, true);
  assert.match(body.result.content[0].text, /Bearer token/);
});

test("unknown tool names are rejected as invalid parameters", async () => {
  const response = await rpc({
    jsonrpc: "2.0", id: 4, method: "tools/call", params: { name: "not_a_tool", arguments: {} }
  });
  const body = await response.json();
  assert.equal(body.error.code, -32602);
});

test("notifications return HTTP 202 without a JSON-RPC body", async () => {
  const response = await rpc({ jsonrpc: "2.0", method: "notifications/initialized" });
  assert.equal(response.status, 202);
  assert.equal(await response.text(), "");
});

test("web panel is served from the Worker root", async () => {
  const response = await worker.fetch(new Request("https://example.workers.dev/"), env, ctx);
  const html = await response.text();
  assert.equal(response.status, 200);
  assert.match(html, /Mindustry Creative MCP/);
  assert.match(html, /Connect Agent/);
});
