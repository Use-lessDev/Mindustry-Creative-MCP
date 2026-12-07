import { McpServer } from "@modelcontextprotocol/server";
import { createMcpHandler } from "agents/mcp/server";
import { z } from "zod";
import { createSpriteSheetLayout, transformPixelGrid, validateSpriteGrid } from "./lib/sprites";
import { createMusicBlueprint } from "./lib/music";

interface Env {
  ASSETS: Fetcher;
}

function textResult(value: unknown) {
  return { content: [{ type: "text" as const, text: JSON.stringify(value, null, 2) }] };
}

function createServer() {
  const server = new McpServer({
    name: "mindustry-creative-mcp",
    version: "0.1.0"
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
      description: "Create an arrangement blueprint for an openDAW music project. This does not yet create an openDAW session or render audio.",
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

  return server;
}

const mcpHandler = createMcpHandler(createServer, { route: "/mcp" });

export default {
  async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    const url = new URL(request.url);
    if (url.pathname === "/health") {
      return Response.json({ ok: true, name: "Mindustry Creative MCP", version: "0.1.0" });
    }
    if (url.pathname === "/mcp" || url.pathname.startsWith("/mcp/")) {
      return mcpHandler(request, env, ctx);
    }
    return env.ASSETS.fetch(request);
  }
} satisfies ExportedHandler<Env>;
