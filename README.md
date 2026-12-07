# Mindustry Creative MCP

**Version:** 0.2.2  
**Status:** MCP foundation + live openDAW Agent Relay bridge. Cloudflare deployment and end-to-end connection still need to be configured and tested.

MCP server and mobile-first panel for Mindustry pixel-art workflows and music editing through a real openDAW browser session.

## What's implemented

### Mindustry / pixel-art tools
- `validate_sprite_grid`: validate dimensions against a pixel grid.
- `create_sprite_sheet_layout`: calculate sprite-sheet rows, columns, spacing and margins.
- `transform_pixel_grid`: mirror or rotate a character-based pixel grid.

### Music planning
- `create_music_blueprint`: create a musical arrangement blueprint with BPM, key, scale, style, duration and track roles.

### Live openDAW bridge
This project forwards calls to the **official openDAW Agent Relay** at `https://live.opendaw.studio/agent/mcp`.

Available MCP tools:
- `opendaw_connection_help`: setup instructions.
- `opendaw_agent_guide`: agent operating rules.
- `opendaw_get_api`: read the actual scripting API from the connected studio.
- `opendaw_get_context`: inspect project, selection, editor focus, playhead and loop.
- `opendaw_begin_task` / `opendaw_end_task`: group edits into one undo step.
- `opendaw_run_script`: execute JavaScript in the connected studio.
- `opendaw_execute_script`: execute one script inside an automatically managed task.

### How the bridge works
1. Open [openDAW](https://opendaw.studio) in a browser and keep the studio tab open.
2. In the studio menu, choose **Connect Agent → OpenDAW Server → Copy Command**.
3. Keep the Bearer token from that command private.
4. Configure your MCP client to connect to this project's deployed `/mcp` endpoint and send `Authorization: Bearer <OPENDAW_TOKEN>`.
5. The Worker forwards each openDAW tool call to the official relay. The token is read from the incoming request and is not stored in this project.

Example client configuration command (replace the Worker host and token locally):
```bash
claude mcp add --transport http mindustry-creative https://YOUR-WORKER.workers.dev/mcp --header "Authorization: Bearer YOUR_OPENDAW_TOKEN"
```

The studio must remain connected. If the browser studio disconnects, script calls cannot run. If the token expires or is rotated, update the MCP client's Authorization header.

## Important security notes

- The Bearer token is a credential for one openDAW studio. Never paste it into chat, source files, issues, screenshots, or commits.
- Scripts execute in the user's connected studio and can modify the open project. Only run them when the user asked for the change.
- The integration does not copy, bundle, or host the openDAW source code. It uses openDAW's published Agent Relay.
- The official relay receives forwarded project/script requests. Review openDAW's privacy and licensing terms before deploying a modified or embedded copy of its SDK/studio.

## What's not done yet

- The complete openDAW interface is **not embedded inside** this panel; it remains the studio at opendaw.studio.
- We have not deployed this Worker to a Cloudflare account.
- End-to-end testing with a real openDAW token and active browser studio remains to be performed.
- The music blueprint is not itself a native openDAW project or audio render.
- Native editable project file generation and WAV/MP3/stem export from this panel are future work.

## Local development

Requirements: Node.js 22+ and npm.

```bash
npm install
npm run typecheck
npm run dev
```

- Panel: http://localhost:8787/
- Health: http://localhost:8787/health
- MCP: http://localhost:8787/mcp

## Cloudflare deployment

```bash
npx wrangler login
npm run typecheck
npm run deploy
```

After deployment, use the generated `workers.dev` URL as the host in the MCP client configuration. Do not place the openDAW token in Wrangler secrets or GitHub.

## Architecture

- Cloudflare Workers serves the static panel and MCP HTTP endpoint.
- Cloudflare Agents SDK `createMcpHandler` creates a stateless MCP server for each request.
- MCP SDK v2 and Zod define and validate the tool schemas.
- openDAW Agent Relay receives authenticated tool calls over HTTPS and routes them to the browser studio connected with that token.

## openDAW licensing

The openDAW repository is licensed under AGPL-3.0-or-later and offers a commercial licensing path. This project currently calls the hosted openDAW relay; it does not redistribute the openDAW studio or SDK. Before bundling, modifying, or hosting openDAW code as part of this product, review its license obligations.

## Versioning

Increment the version for every published change.
