# MCPBR

Monorepo: **registry + gateway** para servidores MCP (HTTP Streamable ou SSE legado).

## Requisitos

- Node.js 20+
- pnpm 9+
- MongoDB (local ou [Atlas](https://www.mongodb.com/atlas))

## Configuração

1. Copie variáveis de ambiente da API:

   ```bash
   cp apps/api/.env.example apps/api/.env
   ```

   Ajuste `MONGODB_URI`, `JWT_SECRET` e opcionalmente `CORS_ORIGIN`.

2. (Opcional) Front em produção: defina `VITE_API_URL` apontando para a URL pública da API (ex.: `https://api.seudominio.com`). Em dev, sem essa variável, o Vite faz proxy para `http://localhost:4000` via prefixo `/api-proxy`.

## Desenvolvimento

Na raiz do repositório:

```bash
pnpm install
pnpm dev
```

Isso sobe Turbo em paralelo (API + web). A API compila `@mcpbr/shared` antes de iniciar.

- **Frontend:** http://localhost:5173  
- **API:** http://localhost:4000  

## Build

```bash
pnpm build
```

## MCP de exemplo: loja feminina

Servidor MCP pronto em `apps/mcp-feminina` com tools:

- `buscar_produtos`
- `consultar_estoque`
- `recomendar_look`
- `calcular_frete`
- `criar_pre_pedido`
- `troca_devolucao`

Rodar separado:

```bash
pnpm --filter @mcpbr/mcp-feminina dev
```

Endpoint para cadastrar na plataforma:

```text
http://127.0.0.1:7071/mcp
```

## Fluxo rápido

1. Registrar conta → Dashboard → **Novo MCP** (URL do seu servidor MCP, transporte e auth upstream).  
2. **Editar MCP** → **Publicar** (sincroniza `list_tools` e marca `published`).  
3. Tornar visibilidade **public** para aparecer no **Catálogo**.  
4. **API Keys** → gerar chave e usar header `X-API-Key` nos endpoints `/gateway/v1/mcps/:slug/tools` e `/gateway/v1/mcps/:slug/tools/:toolName`.  
5. **Logs** lista execuções do gateway para sua conta.

## Estrutura

- `apps/api` — Fastify + MongoDB + MCP client (`@modelcontextprotocol/sdk`)  
- `apps/web` — React + Vite + Tailwind + TanStack Query  
- `apps/mcp-feminina` — servidor MCP de exemplo (atendimento loja feminina)  
- `packages/shared` — Schemas Zod compartilhados  

## Contratos principais da API

| Método | Rota | Auth |
|--------|------|------|
| POST | `/auth/register` | — |
| POST | `/auth/login` | — |
| GET | `/me` | Bearer JWT |
| CRUD | `/mcps`, `/mcps/my`, `/mcps/:id` | Bearer JWT |
| POST | `/mcps/:id/publish`, `/mcps/:id/refresh-tools` | Bearer JWT |
| GET | `/catalog/mcps`, `/catalog/mcps/:slug` | — |
| POST/GET/DELETE | `/api-keys` | Bearer JWT |
| GET | `/executions` | Bearer JWT |
| GET/POST | `/gateway/v1/mcps/:slug/tools`, `/gateway/v1/mcps/:slug/tools/:toolName` | `X-API-Key` (+ rate limit) |
