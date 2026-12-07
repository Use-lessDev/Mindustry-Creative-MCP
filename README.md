# Mindustry Creative MCP

**Versão:** 0.1.0  
**Status:** fundação inicial — ainda não é uma integração completa com openDAW.

Um MCP e painel web mobile-first para apoiar a criação de assets de Mindustry e preparar fluxos de produção musical.

## O que existe nesta versão

### Ferramentas MCP
- `validate_sprite_grid`: valida dimensões e divisibilidade por uma grade de pixels.
- `create_sprite_sheet_layout`: calcula linhas, colunas, margens, espaçamento e tamanho final de uma sprite sheet.
- `transform_pixel_grid`: espelha ou gira um grid textual de pixels.
- `create_music_blueprint`: cria uma especificação de arranjo com BPM, tonalidade, estilo, duração e funções de faixa.

### Painel
- Interface inicial responsiva, em português.
- Rota `/health` para verificar o Worker.
- Endpoint MCP em `/mcp`.

## O que ainda não está pronto

- A interface completa do openDAW incorporada ao painel.
- Controle de uma sessão openDAW pelo agente.
- Projetos editáveis nativos do openDAW e salvamento de sessões.
- Renderização/exportação de WAV, MP3 ou stems.
- Autenticação e armazenamento persistente de projetos.

O blueprint musical desta versão é apenas uma especificação de arranjo. Ele **não** é um arquivo de projeto openDAW nem áudio renderizado.

## Desenvolvimento local

Requisitos: Node.js 20+ e npm.

```bash
npm install
npm run dev
```

- Painel: http://localhost:8787/
- Health: http://localhost:8787/health
- MCP: http://localhost:8787/mcp

## Verificação e publicação

```bash
npm run typecheck
npm run deploy
```

Antes de publicar, configure sua conta Cloudflare no Wrangler. Nenhum segredo deve ser salvo no Git.

## Arquitetura inicial

- Cloudflare Workers: endpoint MCP e entrega do painel estático.
- Cloudflare Agents SDK: handler MCP stateless.
- Zod: validação dos parâmetros das ferramentas.
- openDAW: alvo planejado para a futura camada musical. A integração precisa respeitar a licença AGPL-3.0-or-later ou uma licença comercial compatível.

## Versionamento

A versão será incrementada a cada mudança publicada no projeto.
