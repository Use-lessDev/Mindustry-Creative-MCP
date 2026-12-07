import { McpServer, type CallToolResult } from "@modelcontextprotocol/server";
import { createMcpHandler } from "agents/mcp/server";
import { z } from "zod";
import { createSpriteSheetLayout, transformPixelGrid, validateSpriteGrid } from "./lib/sprites";
import { createMusicBlueprint } from "./lib/music";
import {
  callOpenDawTool,
  executeOpenDawScript,
  OPENDAW_AGENT_GUIDE
} from "./lib/opendaw";

interface Env {
  ASSETS: Fetcher;
}

function textResult(value: unknown) {
  return { content: [{ type: "text" as const, text: JSON.stringify(value, null, 2) }] };
}

// The relay returns the MCP wire shape. Narrow it to the SDK's public result type here.
async function openDawResult(result: Promise<unknown>): Promise<CallToolResult> {
  return await result as CallToolResult;
}

function createServer(request?: Request) {
  const server = new McpServer({
    name: "mindustry-creative-mcp",
    version: "0.2.2"
  });

  server.registerTool(
    "validate_sprite_grid",
    {
      description: "Validate pixel-art dimensions against a chosen Mindustry sprite grid size.",
      inputSchema: z.object({
        width: z.number().int().positive(),
        height: z.number().int().positive(),
        cellSize: z.number().int().positive().default(8)
      })
    },
    async ({ width, height, cellSize }) => textResult(validateSpriteGrid(width, height, cellSize))
  );

  server.registerTool(
    "create_sprite_sheet_layout",
    {
      description: "Calculate a sprite-sheet layout, including rows, columns, spacing, margins, and final dimensions.",
      inputSchema: z.object({
        frameCount: z.number().int().min(1).max(4096),
        columns: z.number().int().min(1).max(256),
        cellWidth: z.number().int().min(1).max(4096),
        cellHeight: z.number().int().min(1).max(4096),
        spacing: z.number().int().min(0).max(256).default(0),
        margin: z.number().int().min(0).max(256).default(0)
      })
    },
    async input => {
      try {
        return textResult(createSpriteSheetLayout(input));
      } catch (error) {
        return textResult({ error: error instanceof Error ? error.message : "Unknown error" });
      }
    }
  );

  server.registerTool(
    "transform_pixel_grid",
    {
      description: "Mirror or rotate a small character-based pixel grid. Each character represents one pixel or palette index.",
      inputSchema: z.object({
        grid: z.array(z.string().min(1).max(256)).min(1).max(256),
        operation: z.enum(["mirror-x", "mirror-y", "rotate-90"])
      })
    },
    async ({ grid, operation }) => {
      try {
        return textResult({ grid: transformPixelGrid(grid, operation), operation });
      } catch (error) {
        return textResult({ error: error instanceof Error ? error.message : "Unknown error" });
      }
    }
  );

  server.registerTool(
    "create_music_blueprint",
    {
      description: "Create an arrangement blueprint for an openDAW music project. This blueprint is not itself an audio file.",
      inputSchema: z.object({
        title: z.string().max(120).default("Untitled Mindustry Track"),
        bpm: z.number().int().min(40).max(240).default(120),
        key: z.string().max(12).default("C"),
        scale: z.string().max(32).default("minor"),
        style: z.string().max(80).default("spatial and mysterious"),
        measures: z.number().int().min(1).max(256).default(16),
        roles: z.array(z.enum(["lead", "bass", "harmony", "drums"])).min(1).default(["lead", "bass", "harmony", "drums"])
      })
    },
    async input => {
      try {
        return textResult(createMusicBlueprint(input));
      } catch (error) {
        return textResult({ error: error instanceof Error ? error.message : "Unknown error" });
      }
    }
  );

  server.registerTool(
    "opendaw_connection_help",
    {
      description: "Explain how to connect an openDAW browser studio to this MCP server. Does not reveal or store tokens.",
      inputSchema: z.object({})
    },
    async () => textResult({
      instructions: [
        "Open https://opendaw.studio and keep the studio tab open.",
        "In the openDAW menu, choose Connect Agent > OpenDAW Server > Copy Command.",
        "The copied command contains a private Bearer token. Keep it secret; do not paste it into chat or commit it.",
        "Configure your MCP client to use this server's /mcp URL and send Authorization: Bearer <the token from the copied command>.",
        "The studio must remain connected while the agent edits the project."
      ],
      upstream: "https://live.opendaw.studio/agent/mcp"
    }));

  server.registerTool(
    "opendaw_agent_guide",
    {
      description: "Read the operating rules for safely editing the connected openDAW project.",
      inputSchema: z.object({})
    },
    async () => textResult(OPENDAW_AGENT_GUIDE)
  );

  server.registerTool(
    "opendaw_get_api",
    {
      description: "Get one part of the actual openDAW JavaScript scripting API. Read part 1 first, then every remaining part before writing scripts.",
      inputSchema: z.object({ part: z.number().int().min(1) })
    },
    async ({ part }) => openDawResult(callOpenDawTool(request, "get_api", { part }))
  );

  server.registerTool(
    "opendaw_get_context",
    {
      description: "Get the connected studio's current project, selected objects, editor focus, playhead and loop range.",
      inputSchema: z.object({})
    },
    async () => openDawResult(callOpenDawTool(request, "get_context", {}))
  );

  server.registerTool(
    "opendaw_begin_task",
    {
      description: "Start or rename an openDAW editing task. Use before a multi-script edit to group changes into one undo step.",
      inputSchema: z.object({ title: z.string().min(1).max(120) })
    },
    async ({ title }) => openDawResult(callOpenDawTool(request, "begin_task", { title }))
  );

  server.registerTool(
    "opendaw_run_script",
    {
      description: "Execute JavaScript in the user's connected openDAW browser studio. This can modify the current music project; use only for a change the user requested.",
      inputSchema: z.object({ code: z.string().min(1).max(100000) })
    },
    async ({ code }) => openDawResult(callOpenDawTool(request, "run_script", { code }))
  );

  server.registerTool(
    "opendaw_execute_script",
    {
      description: "Run one requested JavaScript edit in the connected openDAW studio, automatically grouping it into one task/undo step. Scripts that change a project should finish with project.openInStudio().",
      inputSchema: z.object({
        title: z.string().min(1).max(120),
        code: z.string().min(1).max(100000)
      })
    },
    async ({ title, code }) => openDawResult(executeOpenDawScript(request, title, code))
  );

  server.registerTool(
    "opendaw_end_task",
    {
      description: "Finish the current openDAW editing task.",
      inputSchema: z.object({})
    },
    async () => openDawResult(callOpenDawTool(request, "end_task", {}))
  );

  return server;
}

const mcpHandler = createMcpHandler(
  context => createServer(context?.requestInfo),
  { route: "/mcp" }
);

export default {
  async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    const url = new URL(request.url);
    if (url.pathname === "/health") {
      return Response.json({
        ok: true,
        name: "Mindustry Creative MCP",
        version: "0.2.2",
        integrations: { openDAW: "remote-agent-relay" }
      });
    }
    if (url.pathname === "/mcp") {
      return mcpHandler(request, env, ctx);
    }
    return env.ASSETS.fetch(request);
  }
} satisfies ExportedHandler<Env>;
