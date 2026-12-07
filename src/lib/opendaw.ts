export const OPENDAW_RELAY_URL = "https://live.opendaw.studio/agent/mcp";

export interface OpenDawToolResult {
  resultType: "complete";
  content: Array<{ type: "text"; text: string }>;
  isError?: boolean;
}

interface RelayRpcResponse {
  result?: {
    content?: Array<{ type?: string; text?: string; [key: string]: unknown }>;
    isError?: boolean;
    structuredContent?: unknown;
  };
  error?: { code?: number; message?: string };
}

const toolText = (text: string, isError = false): OpenDawToolResult => ({
  resultType: "complete",
  content: [{ type: "text", text }],
  ...(isError ? { isError: true } : {})
});

function bearerHeader(request?: Request): string | null {
  const value = request?.headers.get("authorization");
  return value && /^Bearer\s+\S+$/i.test(value) ? value : null;
}

/**
 * Forward a single MCP tool call to the official openDAW Agent Relay.
 * The token is read from the inbound MCP request and is never persisted.
 */
export async function callOpenDawTool(
  request: Request | undefined,
  name: string,
  args: Record<string, unknown> = {}
): Promise<OpenDawToolResult> {
  const authorization = bearerHeader(request);
  if (authorization === null) {
    return toolText(
      "openDAW ainda não está autorizado. Abra o estúdio, vá ao menu > Connect Agent > OpenDAW Server > Copy Command. Configure este MCP com o token Bearer gerado. Não publique nem compartilhe esse token.",
      true
    );
  }

  try {
    const response = await fetch(OPENDAW_RELAY_URL, {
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

    const raw = await response.text();
    let payload: RelayRpcResponse;
    try {
      payload = JSON.parse(raw) as RelayRpcResponse;
    } catch {
      return toolText(
        `O relay do openDAW respondeu em formato inesperado (HTTP ${response.status}).`,
        true
      );
    }

    if (!response.ok) {
      if (response.status === 401) {
        return toolText(
          "Token do openDAW inválido ou expirado. Gere um novo em openDAW > Connect Agent > New Token e atualize o cabeçalho Authorization do MCP.",
          true
        );
      }
      if (response.status === 429) {
        return toolText("O relay do openDAW limitou temporariamente as tentativas. Tente novamente mais tarde.", true);
      }
      return toolText(
        payload.error?.message ?? `Falha no relay do openDAW (HTTP ${response.status}).`,
        true
      );
    }

    if (payload.error) {
      return toolText(payload.error.message ?? "O relay do openDAW retornou um erro MCP.", true);
    }

    const result = payload.result;
    if (!result) return toolText("O relay do openDAW retornou uma resposta vazia.", true);

    const messages = Array.isArray(result.content)
      ? result.content.map(item =>
          item.type === "text" && typeof item.text === "string"
            ? item.text
            : JSON.stringify(item)
        )
      : [];

    const text = messages.length > 0
      ? messages.join("\n")
      : JSON.stringify(result.structuredContent ?? result, null, 2);

    return toolText(text, result.isError === true);
  } catch (error) {
    const message = error instanceof Error ? error.message : "erro de rede desconhecido";
    return toolText(`Não foi possível alcançar o relay do openDAW: ${message}`, true);
  }
}

export async function executeOpenDawScript(
  request: Request | undefined,
  title: string,
  code: string
): Promise<OpenDawToolResult> {
  const started = await callOpenDawTool(request, "begin_task", { title });
  if (started.isError) return started;

  try {
    return await callOpenDawTool(request, "run_script", { code });
  } finally {
    // Finish the studio task even when the script itself reports an error.
    await callOpenDawTool(request, "end_task", {});
  }
}

export const OPENDAW_AGENT_GUIDE = `# Mindustry Creative MCP — openDAW agent guide

You can control the openDAW studio connected to this MCP. Calls run in the user's open browser studio, not on this Worker.

## Required workflow
1. Call opendaw_get_api with part=1. The response tells you how many API parts exist. Read every part in order before writing a script.
2. When the user refers to the current, selected, or open project/device/region, call opendaw_get_context first.
3. Work in the existing project. Create a new project only when the user explicitly asks for one.
4. For multi-call edits, call opendaw_begin_task before the first change and opendaw_end_task when done. For a single script, prefer opendaw_execute_script; it wraps the script in one studio task/undo step.
5. Scripts that change a project should finish by calling project.openInStudio() so the result returns to the visible studio.
6. Ask the user for approval before calling openDAW.addSample because it adds files to the user's sample library.
7. Only compose or change musical content when the user explicitly asks. Follow the requested musical direction; do not invent additional sections or instruments.

## Tool purposes
- opendaw_get_api: read the actual TypeScript scripting API supplied by the connected openDAW version.
- opendaw_get_context: inspect project, selection, editor focus, playhead and loop.
- opendaw_run_script: execute JavaScript in the connected studio.
- opendaw_execute_script: execute one script inside a single begin/end task.
- opendaw_begin_task / opendaw_end_task: group several scripts into one studio undo step.
- opendaw_connection_help: explain how to connect the studio.

Never ask the user to paste a token into chat. Never print, store, or commit the bearer token.`;
