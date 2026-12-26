# Backend Architecture

## Express Application Layout

```
apps/api/src/
├── config/       env, database (Prisma), Redis
├── middleware/   auth, error, rate-limit, validation (zod), role
├── modules/      feature modules (see below)
├── common/       errors, logger, pagination helpers, response builder, utils
├── routes/       aggregate router (/api/v1/* → modules/*/routes.ts)
├── app.ts        Express app assembly, middleware stack, 404
└── server.ts     Node HTTP bootstrap, graceful shutdown
```

## Feature Module Convention

Each module under `src/modules/<name>/` contains:

- `<name>.controller.ts` — request/response handling only (no biz logic)
- `<name>.service.ts` — pure business logic, calls Prisma via injected client
- `<name>.routes.ts` — Express Router, binds controllers, applies `auth.middleware` / `role.middleware` / `validation.middleware(schema)`
- `<name>.types.ts` — module-local types (re-export domain types from `@scs/shared-types`)

## Auth Middleware Pipeline

```
request
  → helmet / cors / compression / morgan
  → cookie-parser
  → rate-limit (Redis-backed per-IP and per-user)
  → express.json()
  → route match
    → auth.middleware (JWT access token check)
    → role.middleware (role whitelist)
    → validation.middleware (zod DTO on body/query/params)
    → controller
  → error.middleware (AppError → structured JSON)
```

## Redis

Used for:

- JWT blacklist (logout)
- Rate limiting buckets
- Session cache for heavy queries (marketplace listings, search results)
- Pub/sub for realtime channels (IoT alerts, offer updates)

If Redis is unavailable the app degrades gracefully — feature flags in `config/env.ts`.
