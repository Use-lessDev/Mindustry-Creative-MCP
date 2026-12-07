const VERSION = "0.3.1";
const PROTOCOL_VERSION = "2025-11-25";
const OPENDAW_RELAY = "https://live.opendaw.studio/agent/mcp";

const tool = (name, description, properties = {}, required = []) => ({
  name,
  description,
  inputSchema: {
    type: "object",
    properties,
    required,
    additionalProperties: false
  }
});

const TOOLS = [
  tool("validate_sprite_grid", "Validate a sprite size against a pixel grid and return its cell dimensions.", {
    width: { type: "integer", minimum: 1 },
    height: { type: "integer", minimum: 1 },
    cellSize: { type: "integer", minimum: 1, default: 8 }
  }, ["width", "height"]),
  tool("create_sprite_sheet_layout", "Calculate rows, columns, spacing, margins and final sprite-sheet dimensions.", {
    frameCount: { type: "integer", minimum: 1, maximum: 4096 },
    columns: { type: "integer", minimum: 1, maximum: 256 },
    cellWidth: { type: "integer", minimum: 1, maximum: 4096 },
    cellHeight: { type: "integer", minimum: 1, maximum: 4096 },
    spacing: { type: "integer", minimum: 0, maximum: 256, default: 0 },
    margin: { type: "integer", minimum: 0, maximum: 256, default: 0 }
  }, ["frameCount", "columns", "cellWidth", "cellHeight"]),
  tool("transform_pixel_grid", "Mirror or rotate a rectangular character-based pixel grid.", {
    grid: { type: "array", minItems: 1, maxItems: 256, items: { type: "string", minLength: 1, maxLength: 256 } },
    operation: { type: "string", enum: ["mirror-x", "mirror-y", "rotate-90"] }
  }, ["grid", "operation"]),
  tool("create_music_blueprint", "Create a track arrangement blueprint. This describes the music but does not render audio.", {
    title: { type: "string", maxLength: 120, default: "Untitled Mindustry Track" },
    bpm: { type: "integer", minimum: 40, maximum: 240, default: 120 },
    key: { type: "string", maxLength: 12, default: "C" },
    scale: { type: "string", maxLength: 32, default: "minor" },
    style: { type: "string", maxLength: 80, default: "spatial and mysterious" },
    measures: { type: "integer", minimum: 1, maximum: 256, default: 16 },
    roles: { type: "array", minItems: 1, items: { type: "string", enum: ["lead", "bass", "harmony", "drums"] }, default: ["lead", "bass", "harmony", "drums"] }
  }),
  tool("opendaw_connection_help", "Explain how to connect a real openDAW browser studio to this MCP. Does not ask for or store the token."),
  tool("opendaw_agent_guide", "Read the required operating rules for editing a connected openDAW project."),
  tool("opendaw_begin_task", "Start an openDAW task before other studio calls. The studio groups changes into one undo step.", {
    title: { type: "string", minLength: 1, maxLength: 120 }
  }, ["title"]),
  tool("opendaw_get_api", "Read one part of the actual openDAW JavaScript scripting API. Read part 1 and every subsequent part before writing scripts.", {
    part: { type: "integer", minimum: 1 }
  }, ["part"]),
  tool("opendaw_get_context", "Inspect the connected studio's current project, selection, editor focus, playhead and loop range."),
  tool("opendaw_run_script", "Execute JavaScript in the connected openDAW browser studio. It can change the current project; only use when the user explicitly requested the change.", {
    code: { type: "string", minLength: 1, maxLength: 100000 }
  }, ["code"]),
  tool("opendaw_end_task", "Finish the current openDAW task after the requested work is complete or cancelled.")
];

const AGENT_GUIDE = [
  "You control the openDAW studio connected to this MCP. Calls run in the user's open browser studio, not on this Worker.",
  "",
  "Required workflow:",
  "1. Call opendaw_begin_task first, before any other openDAW tool call. Use a short title.",
  "2. Call opendaw_get_api with part=1, then read every remaining API part in order before writing your first script.",
  "3. If the user refers to the current, selected, or open project/device/region/notes, call opendaw_get_context before editing.",
  "4. Work in the existing project (openDAW.getProject()). Create a new project only when the user explicitly asks.",
  "5. Use opendaw_run_script for JavaScript, not TypeScript. Top-level await and return are supported.",
  "6. End every script that changes the project with project.openInStudio() so the result is visible in the studio.",
  "7. Ask the user for approval in chat before any script calls openDAW.addSample, because it adds files to the user's sample library.",
  "8. Call opendaw_end_task when finished, cancelled, or when giving up. If the studio reports cancellation, stop.",
  "9. Only compose or generate music when the user explicitly asks. Do exactly what they requested; do not invent extra sections or instruments.",
  "",
  "Never ask the user to paste a token into chat. Never print, store, or commit the Bearer token."
].join("\n");

const PAGE = [
  "<!doctype html>",
  '<html lang="pt-BR"><head><meta charset="utf-8">',
  '<meta name="viewport" content="width=device-width,initial-scale=1">',
  '<meta name="theme-color" content="#17151f"><title>Mindustry Creative MCP</title>',
  "<style>",
  ":root{color-scheme:dark;--bg:#111018;--panel:#1c1926;--line:#393348;--text:#f2efff;--muted:#aaa4bd;--accent:#b69cff}",
  "*{box-sizing:border-box}body{margin:0;background:radial-gradient(circle at top,#2b2140 0,#111018 56%);color:var(--text);font:16px system-ui,sans-serif;min-height:100vh}",
  "main{width:min(900px,100%);margin:auto;padding:28px 18px 56px}.eyebrow{color:var(--accent);font-size:.76rem;font-weight:700;letter-spacing:.14em;text-transform:uppercase}",
  "h1{font-size:clamp(2.1rem,8vw,3.5rem);line-height:1.02;margin:12px 0}h2{font-size:1.12rem;margin:0 0 10px}",
  "p,li{color:var(--muted);line-height:1.65}.tag{display:inline-block;color:#e2d8ff;background:#34294b;border-radius:99px;padding:5px 10px;font-size:.78rem}",
  ".grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,230px),1fr));gap:14px;margin:24px 0}",
  "article,.setup{background:var(--panel);border:1px solid var(--line);border-radius:16px;padding:19px}",
  "code,pre{background:#292536;color:#e0d4ff;border-radius:8px;overflow-wrap:anywhere;white-space:pre-wrap;padding:8px}",
  "a{color:#d0beff}.btn{border:1px solid #806cad;background:#382d50;color:white;border-radius:10px;padding:11px 14px;font:inherit;cursor:pointer;margin:6px 6px 6px 0}",
  ".status{margin-top:18px;padding:13px 15px;border-left:3px solid var(--accent);background:#211d2c;border-radius:8px}",
  "footer{margin-top:24px;color:var(--muted);font-size:.84rem}",
  "</style></head><body><main>",
  '<div class="eyebrow">MCP · Pixel art · Music</div>',
  "<h1>Mindustry<br>Creative MCP</h1>",
  "<p>Ferramentas de criação para Mindustry e conexão autenticada com uma sessão real do openDAW.</p>",
  '<span class="tag">v' + VERSION + " · Worker publicado</span>",
  '<section class="grid">',
  "<article><h2>Pixel art</h2><p>Validação de grades, cálculo de sprite sheets, espelhamento e rotação de grids.</p></article>",
  "<article><h2>Music workspace</h2><p>Blueprints de arranjo e ferramentas para consultar e editar o projeto aberto no openDAW.</p></article>",
  "<article><h2>Agente</h2><p>Leitura da API, inspeção do projeto, execução de scripts e agrupamento de edições em uma etapa de desfazer.</p></article>",
  "</section>",
  '<section class="setup"><h2>Conectar um cliente MCP</h2>',
  '<p>1. Abra <a href="https://opendaw.studio" target="_blank" rel="noopener noreferrer">openDAW</a> e mantenha o estúdio aberto.</p>',
  "<p>2. No menu do estúdio, escolha <strong>Connect Agent → OpenDAW Server → Copy Command</strong>. O comando contém um Bearer token privado.</p>",
  "<p>3. Configure seu cliente MCP com o endereço abaixo e o cabeçalho Authorization. Não envie o token para este site, para o chat ou para o GitHub.</p>",
  '<p><strong>Endpoint MCP</strong></p><pre id="endpoint">Carregando…</pre>',
  '<button class="btn" id="copy-url">Copiar endpoint</button>',
  '<p><strong>Cabeçalho de autenticação para ferramentas openDAW</strong></p><pre>Authorization: Bearer SEU_TOKEN_PRIVADO_DO_OPENDAW</pre>',
  '<button class="btn" id="copy-config">Copiar modelo JSON</button>',
  '<p>O servidor não armazena o token. Ele o encaminha diretamente ao relay oficial do openDAW nas chamadas que controlam o estúdio. Mantenha o navegador do estúdio conectado.</p>',
  "</section>",
  '<div class="status" id="health">Verificando o estado do servidor…</div>',
  '<footer>Mindustry Creative MCP · v' + VERSION + " · <a href=\"/health\">Health check</a></footer>",
  "</main><script>",
  'const endpoint=location.origin+"/mcp";document.getElementById("endpoint").textContent=endpoint;',
  'const config={type:"http",url:endpoint,headers:{Authorization:"Bearer SEU_TOKEN_PRIVADO_DO_OPENDAW"}};',
  'document.getElementById("copy-url").addEventListener("click",async()=>{await navigator.clipboard.writeText(endpoint);document.getElementById("copy-url").textContent="Endpoint copiado";});',
  'document.getElementById("copy-config").addEventListener("click",async()=>{await navigator.clipboard.writeText(JSON.stringify(config,null,2));document.getElementById("copy-config").textContent="Modelo copiado";});',
  'fetch("/health").then(r=>r.json()).then(d=>{document.getElementById("health").textContent="Servidor online · "+d.tools+" ferramentas MCP · openDAW: relay configurado (token e estúdio conectados pelo usuário).";}).catch(()=>{document.getElementById("health").textContent="Não foi possível consultar o health check.";});',
  "</script></body></html>"
].join("\n");

function jsonResponse(body, status = 200, extraHeaders = {}) {
  const headers = new Headers({
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    ...extraHeaders
  });
  return new Response(body === null ? null : JSON.stringify(body), { status, headers });
}

function corsHeaders() {
  return {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Accept, Authorization, MCP-Protocol-Version",
    "Access-Control-Expose-Headers": "MCP-Protocol-Version",
    "Access-Control-Max-Age": "86400"
  };
}

function success(id, result, protocolVersion) {
  return jsonResponse({ jsonrpc: "2.0", id, result }, 200, {
    ...corsHeaders(),
    "MCP-Protocol-Version": protocolVersion
  });
}

function rpcError(id, code, message, protocolVersion) {
  return jsonResponse({ jsonrpc: "2.0", id, error: { code, message } }, 200, {
    ...corsHeaders(),
    "MCP-Protocol-Version": protocolVersion
  });
}

function contentResult(value, isError = false) {
  return {
    content: [{ type: "text", text: typeof value === "string" ? value : JSON.stringify(value, null, 2) }],
    ...(isError ? { isError: true } : {})
  };
}

function assertInteger(value, name, min, max) {
  if (!Number.isInteger(value) || value < min || (max !== undefined && value > max)) {
    throw new Error(name + " must be an integer between " + min + " and " + (max ?? "infinity"));
  }
}

function validateSpriteGrid(args) {
  assertInteger(args.width, "width", 1);
  assertInteger(args.height, "height", 1);
  const cellSize = args.cellSize === undefined ? 8 : args.cellSize;
  assertInteger(cellSize, "cellSize", 1);
  const errors = [];
  if (args.width % cellSize !== 0) errors.push("width must be divisible by cellSize");
  if (args.height % cellSize !== 0) errors.push("height must be divisible by cellSize");
  return {
    valid: errors.length === 0,
    width: args.width,
    height: args.height,
    cellSize,
    columns: errors.length === 0 ? args.width / cellSize : null,
    rows: errors.length === 0 ? args.height / cellSize : null,
    errors
  };
}

function createSpriteSheetLayout(args) {
  assertInteger(args.frameCount, "frameCount", 1, 4096);
  assertInteger(args.columns, "columns", 1, 256);
  assertInteger(args.cellWidth, "cellWidth", 1, 4096);
  assertInteger(args.cellHeight, "cellHeight", 1, 4096);
  const spacing = args.spacing === undefined ? 0 : args.spacing;
  const margin = args.margin === undefined ? 0 : args.margin;
  assertInteger(spacing, "spacing", 0, 256);
  assertInteger(margin, "margin", 0, 256);
  const rows = Math.ceil(args.frameCount / args.columns);
  return {
    frameCount: args.frameCount,
    columns: args.columns,
    rows,
    cellWidth: args.cellWidth,
    cellHeight: args.cellHeight,
    spacing,
    margin,
    sheetWidth: margin * 2 + args.columns * args.cellWidth + Math.max(0, args.columns - 1) * spacing,
    sheetHeight: margin * 2 + rows * args.cellHeight + Math.max(0, rows - 1) * spacing
  };
}

function transformPixelGrid(args) {
  if (!Array.isArray(args.grid) || args.grid.length === 0 || args.grid.length > 256) {
    throw new Error("grid must contain between 1 and 256 rows");
  }
  if (!["mirror-x", "mirror-y", "rotate-90"].includes(args.operation)) {
    throw new Error("operation must be mirror-x, mirror-y, or rotate-90");
  }
  const grid = args.grid.map(row => {
    if (typeof row !== "string" || row.length < 1 || row.length > 256) {
      throw new Error("each grid row must be a string of 1 to 256 characters");
    }
    return Array.from(row);
  });
  const width = grid[0].length;
  if (grid.some(row => row.length !== width)) throw new Error("grid must be rectangular");
  if (args.operation === "mirror-x") {
    return grid.map(row => row.slice().reverse().join(""));
  }
  if (args.operation === "mirror-y") {
    return grid.slice().reverse().map(row => row.join(""));
  }
  const result = [];
  for (let x = 0; x < width; x++) {
    let row = "";
    for (let y = grid.length - 1; y >= 0; y--) row += grid[y][x];
    result.push(row);
  }
  return result;
}

function createMusicBlueprint(args) {
  const bpm = args.bpm === undefined ? 120 : args.bpm;
  const measures = args.measures === undefined ? 16 : args.measures;
  assertInteger(bpm, "bpm", 40, 240);
  assertInteger(measures, "measures", 1, 256);
  const roles = args.roles === undefined ? ["lead", "bass", "harmony", "drums"] : args.roles;
  const validRoles = ["lead", "bass", "harmony", "drums"];
  if (!Array.isArray(roles) || roles.length === 0 || roles.some(role => !validRoles.includes(role))) {
    throw new Error("roles must contain at least one of lead, bass, harmony, drums");
  }
  const descriptions = {
    lead: ["Main melodic voice; carry the recognizable motif.", "Choose a clear synth, mallet, or plucked instrument."],
    bass: ["Low-frequency foundation; reinforce the harmonic rhythm.", "Choose a mono synth bass or muted low instrument."],
    harmony: ["Chordal or atmospheric layer; support the mood without masking the lead.", "Choose a warm pad, strings, or soft keys."],
    drums: ["Percussion groove; establish pulse and transitions.", "Choose a compact electronic or acoustic kit."]
  };
  const uniqueRoles = Array.from(new Set(roles));
  return {
    schemaVersion: 1,
    title: typeof args.title === "string" && args.title.trim() ? args.title.trim() : "Untitled Mindustry Track",
    tempo: { bpm, timeSignature: "4/4" },
    harmony: { key: args.key || "C", scale: args.scale || "minor" },
    style: args.style || "spatial and mysterious",
    length: { measures, beats: measures * 4 },
    tracks: uniqueRoles.map((role, index) => ({
      id: "track-" + (index + 1),
      role,
      description: descriptions[role][0],
      instrumentHint: descriptions[role][1]
    })),
    daw: {
      target: "openDAW",
      status: "blueprint-only",
      note: "This is an arrangement specification, not yet a native openDAW project or rendered audio file."
    }
  };
}

async function callOpenDaw(request, name, args = {}) {
  const authorization = request.headers.get("authorization");
  if (!authorization || !/^Bearer\s+\S+$/i.test(authorization)) {
    return contentResult(
      "openDAW ainda não foi autorizado. Abra o estúdio, escolha Connect Agent > OpenDAW Server > Copy Command e configure o cabeçalho Authorization deste MCP com o Bearer token gerado. Não cole o token no chat nem no GitHub.",
      true
    );
  }

  let response;
  try {
    response = await fetch(OPENDAW_RELAY, {
      method: "POST",
      headers: {
        Authorization: authorization,
        "Content-Type": "application/json",
        Accept: "application/json"
      },
      redirect: "error",
      body: JSON.stringify({
        jsonrpc: "2.0",
        id: 1,
        method: "tools/call",
        params: { name, arguments: args }
      })
    });
  } catch (error) {
    return contentResult("Não foi possível alcançar o relay oficial do openDAW: " + (error instanceof Error ? error.message : "network error"), true);
  }

  let payload;
  try {
    payload = await response.json();
  } catch {
    return contentResult("O relay do openDAW respondeu com conteúdo não JSON (HTTP " + response.status + ").", true);
  }
  if (!response.ok) {
    const message = typeof payload.error === "string" ? payload.error :
      (payload.error && payload.error.message) || ("Falha no relay do openDAW (HTTP " + response.status + ").");
    return contentResult(message, true);
  }
  if (payload.error) {
    return contentResult(payload.error.message || "Erro JSON-RPC do relay openDAW.", true);
  }
  if (!payload.result) return contentResult("O relay do openDAW retornou uma resposta vazia.", true);

  const result = payload.result;
  const messages = Array.isArray(result.content) ? result.content.map(item => {
    return item && item.type === "text" && typeof item.text === "string" ? item.text : JSON.stringify(item);
  }) : [];
  const text = messages.length ? messages.join("\n") : JSON.stringify(result.structuredContent ?? result, null, 2);
  return contentResult(text, result.isError === true);
}

async function callTool(name, args, request) {
  try {
    switch (name) {
      case "validate_sprite_grid":
        return contentResult(validateSpriteGrid(args));
      case "create_sprite_sheet_layout":
        return contentResult(createSpriteSheetLayout(args));
      case "transform_pixel_grid":
        return contentResult({ grid: transformPixelGrid(args), operation: args.operation });
      case "create_music_blueprint":
        return contentResult(createMusicBlueprint(args));
      case "opendaw_connection_help":
        return contentResult({
          instructions: [
            "Open https://opendaw.studio and keep the studio tab open.",
            "In the studio menu, choose Connect Agent > OpenDAW Server > Copy Command.",
            "Keep the copied Bearer token private.",
            "Configure this MCP URL with the HTTP Authorization header: Bearer <your openDAW token>.",
            "The studio browser must remain connected while the agent edits the project."
          ],
          relay: OPENDAW_RELAY
        });
      case "opendaw_agent_guide":
        return contentResult(AGENT_GUIDE);
      case "opendaw_begin_task":
        if (typeof args.title !== "string" || !args.title.trim() || args.title.length > 120) throw new Error("title must contain 1 to 120 characters");
        return await callOpenDaw(request, "begin_task", { title: args.title });
      case "opendaw_get_api":
        assertInteger(args.part, "part", 1);
        return await callOpenDaw(request, "get_api", { part: args.part });
      case "opendaw_get_context":
        return await callOpenDaw(request, "get_context", {});
      case "opendaw_run_script":
        if (typeof args.code !== "string" || !args.code.trim() || args.code.length > 100000) throw new Error("code must contain 1 to 100000 characters");
        return await callOpenDaw(request, "run_script", { code: args.code });
      case "opendaw_end_task":
        return await callOpenDaw(request, "end_task", {});
      default:
        return contentResult("Unknown tool: " + name, true);
    }
  } catch (error) {
    return contentResult(error instanceof Error ? error.message : String(error), true);
  }
}

async function handleMcp(request) {
  if (request.method !== "POST") {
    return new Response("Method Not Allowed", { status: 405, headers: { ...corsHeaders(), Allow: "POST, OPTIONS" } });
  }
  let message;
  try {
    message = await request.json();
  } catch {
    return rpcError(null, -32700, "Parse error", PROTOCOL_VERSION);
  }
  if (!message || typeof message !== "object" || Array.isArray(message) || message.jsonrpc !== "2.0" || typeof message.method !== "string") {
    return rpcError(message && message.id !== undefined ? message.id : null, -32600, "Invalid Request", PROTOCOL_VERSION);
  }

  const hasId = Object.prototype.hasOwnProperty.call(message, "id");
  const id = hasId ? message.id : null;
  const requestVersion = request.headers.get("MCP-Protocol-Version") || PROTOCOL_VERSION;

  if (!hasId && message.method.startsWith("notifications/")) {
    return new Response(null, { status: 202, headers: corsHeaders() });
  }
  if (!hasId) {
    return rpcError(null, -32600, "Requests must include an id", requestVersion);
  }

  if (message.method === "initialize") {
    const requested = message.params && message.params.protocolVersion;
    const supported = ["2025-11-25", "2025-06-18", "2025-03-26", "2024-11-05"];
    const negotiated = supported.includes(requested) ? requested : PROTOCOL_VERSION;
    return success(id, {
      protocolVersion: negotiated,
      capabilities: { tools: { listChanged: false } },
      serverInfo: { name: "mindustry-creative-mcp", version: VERSION },
      instructions: "Use pixel-art tools for Mindustry assets. For openDAW, begin each task, read every API part before scripting, inspect context when editing the current selection, and end each task."
    }, negotiated);
  }

  if (message.method === "ping") return success(id, {}, requestVersion);
  if (message.method === "tools/list") return success(id, { tools: TOOLS }, requestVersion);

  if (message.method === "tools/call") {
    const params = message.params || {};
    if (typeof params.name !== "string" || !TOOLS.some(item => item.name === params.name)) {
      return rpcError(id, -32602, "Unknown tool name", requestVersion);
    }
    const args = params.arguments === undefined ? {} : params.arguments;
    if (!args || typeof args !== "object" || Array.isArray(args)) {
      return rpcError(id, -32602, "Tool arguments must be an object", requestVersion);
    }
    const result = await callTool(params.name, args, request);
    return success(id, result, requestVersion);
  }

  return rpcError(id, -32601, "Method not found: " + message.method, requestVersion);
}

export default {
  async fetch(request) {
    const url = new URL(request.url);
    const cors = corsHeaders();

    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: cors });
    }
    if (url.pathname === "/health") {
      return jsonResponse({
        ok: true,
        name: "Mindustry Creative MCP",
        version: VERSION,
        protocol: PROTOCOL_VERSION,
        endpoint: "/mcp",
        tools: TOOLS.length,
        integrations: { openDAW: "official-agent-relay", tokenRequired: true }
      }, 200, cors);
    }
    if (url.pathname === "/mcp") return handleMcp(request);
    if (url.pathname === "/" || url.pathname === "/index.html") {
      return new Response(PAGE, {
        status: 200,
        headers: {
          ...cors,
          "Content-Type": "text/html; charset=utf-8",
          "Cache-Control": "no-store",
          "X-Content-Type-Options": "nosniff",
          "Referrer-Policy": "no-referrer"
        }
      });
    }
    return new Response("Not Found", { status: 404, headers: cors });
  }
};
