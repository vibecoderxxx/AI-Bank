# Workspace

## Overview

pnpm workspace monorepo using TypeScript. Each package manages its own dependencies.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **API framework**: Express 5
- **Database**: PostgreSQL + Drizzle ORM
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (CJS bundle)
- **AI**: OpenAI via Replit AI Integrations proxy

## Artifacts

### Digital Bank Mobile App (`artifacts/digital-bank`)
- **Type**: Expo mobile app
- **Preview**: `/`
- **Screens**:
  - Home: Balance display, quick actions (Scan, Add Money, Receive, Transfer), PayLater/Invest promos, services grid, recent transactions
  - Transactions: Searchable/filterable transaction history with category filters
  - Cards: Virtual cards management with freeze/unfreeze controls
  - AI Chat: AI banking assistant powered by GPT-5.2 via streaming SSE
  - Profile: Account overview, savings goal progress, settings menu
  - Transfer: Money transfer flow with recent contacts
- **Colors**: Deep cobalt blue (`#1a3aff`) primary, purple gradient accent

### API Server (`artifacts/api-server`)
- Express.js REST API
- OpenAI conversation routes: `/api/openai/conversations/*`
- Database: PostgreSQL via Drizzle ORM (conversations and messages tables)

## Key Commands

- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- `pnpm --filter @workspace/api-server run dev` — run API server locally

See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details.
