# Mindustry Creative MCP

**Versão:** 0.3.0  
**Entrada de produção:** `worker.js`  
**Runtime:** Cloudflare Workers, sem dependências npm no runtime.

MCP para ferramentas de sprites do Mindustry e automação de uma sessão real do openDAW.

## Ferramentas MCP

### Sprites e pixel art
- `validate_sprite_grid` — confere dimensões e calcula a grade de pixels.
- `create_sprite_sheet_layout` — calcula linhas, colunas, espaçamento, margens e tamanho final.
- `transform_pixel_grid` — espelha ou gira uma matriz de pixels.

### Música
- `create_music_blueprint` — cria um blueprint de arranjo com BPM, tonalidade, escala, duração e funções de faixa.
- O blueprint é uma especificação. Ele não é um arquivo de projeto openDAW nem um áudio renderizado.

### openDAW
- `opendaw_connection_help` — instruções de conexão.
- `opendaw_agent_guide` — fluxo de trabalho e regras do agente.
- `opendaw_begin_task` / `opendaw_end_task` — iniciam e encerram uma tarefa de edição, agrupando ações em uma etapa de desfazer.
- `opendaw_get_api` — lê as declarações reais da API da sessão conectada.
- `opendaw_get_context` — consulta projeto, seleção, editor, playhead e loop.
- `opendaw_run_script` — executa JavaScript na sessão do estúdio conectada.

## Publicação

O Worker serve a página mobile em `/`, o health check em `/health` e o endpoint MCP Streamable HTTP em `/mcp`.

Para publicar ou atualizar:

```bash
npm install
npm run build
npx wrangler login
npm run deploy
```

Para executar localmente:

```bash
npm run dev
```

## Conectar ao openDAW

1. Abra [openDAW](https://opendaw.studio) e mantenha o estúdio aberto no navegador.
2. No menu do openDAW, escolha **Connect Agent → OpenDAW Server → Copy Command**.
3. Mantenha o Bearer token privado.
4. Configure seu cliente MCP com a URL `https://mindustry-creative-mcp.morajoetorajo2.workers.dev/mcp` e o cabeçalho `Authorization: Bearer SEU_TOKEN`.
5. Mantenha o estúdio conectado enquanto o agente trabalha.

Exemplo de configuração HTTP genérica:

```json
{
  "type": "http",
  "url": "https://mindustry-creative-mcp.morajoetorajo2.workers.dev/mcp",
  "headers": {
    "Authorization": "Bearer SEU_TOKEN_PRIVADO_DO_OPENDAW"
  }
}
```

O Worker não grava o token em KV, D1, R2 ou arquivo. Ele encaminha o cabeçalho Authorization à API oficial do relay do openDAW apenas nas chamadas das ferramentas de estúdio. Não cole esse token em conversas, issues, capturas de tela ou commits.

## Testes

```bash
npm run typecheck
npm test
npm run build
```

Os testes verificam o handshake MCP, listagem e execução de ferramentas, operações de pixel art, blueprint musical, ausência de token, notificações e página web.

## Limitações atuais

- O painel mobile é próprio; o estúdio openDAW permanece aberto no site oficial em outra aba. A interface completa do openDAW ainda não está incorporada em iframe ou compilada dentro deste Worker.
- Edições no projeto openDAW são realizadas por scripts executados na sessão do navegador. É necessário que essa sessão esteja conectada e que o cliente envie o token.
- O blueprint musical não gera automaticamente um projeto nativo, nem exporta WAV/MP3. O agente pode editar o projeto aberto usando a API oficial de scripting, mas exportação autônoma pelo nosso painel ainda não foi implementada.
- Não há armazenamento persistente de arquivos musicais no Worker nesta versão.
- A ponte usa o relay hospedado do openDAW; não redistribui o código-fonte do estúdio.

## Licença openDAW

O repositório openDAW é distribuído sob AGPL-3.0-or-later, com opção de licença comercial. Este projeto utiliza o relay hospedado e não incorpora nem modifica o código do estúdio. Antes de embutir ou redistribuir partes do openDAW, revise as obrigações da licença.
