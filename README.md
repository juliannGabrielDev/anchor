# Anchor

Centralized identity and single sign-on for first-party applications.

**v0.2.0 Core Infrastructure prerelease published (`ae9b154`, PR #9, CI `50555981442`)** · `v0.3.0` (`ANCHOR-SEC-004`) in progress · License pending

## Prerequisites

- [Bun](https://bun.sh/) `1.4.4` (workspace package manager and script runner)
- Node.js `22.24.0` (used in CI alongside Bun; runs Wrangler `4.176.0` and the Worker scripts)
- Git

No cloud credentials, Cloudflare account, login, or remote database are required for local development, builds, migrations, or tests.

## Getting started

```sh
git clone https://github.com/juliannGabrielDev/anchor.git
cd anchor
bun install --frozen-lockfile
bun run dev
```

Read [AGENTS.md](AGENTS.md), [PROJECT_STATUS.md](docs/PROJECT_STATUS.md), and [DEVELOPMENT_STANDARDS.md](docs/DEVELOPMENT_STANDARDS.md) before starting a new task branch.

## Workspace layout

- `apps/anchor` — SvelteKit 3, Svelte 5, strict TypeScript, Tailwind v4, and `@sveltejs/adapter-cloudflare` bilingual preview shell.
- `apps/anchor/scripts/db-env.mjs` — Shared fail-closed environment resolver and Wrangler config builder (`development` default, `test`, explicit `staging`; `production` reserved and blocked).
- `apps/anchor/cloudflare.config.ts` — Application runtime configuration for SvelteKit 3 / `@sveltejs/adapter-cloudflare` (resolves via `ANCHOR_ENV`, defaulting safely to local `DB`).
- `apps/anchor/wrangler.jsonc` — CLI-only configuration for local D1 migrations (`wrangler d1 migrations apply --local --persist-to .cloudflare/state`).
- `apps/anchor/scripts/staging.mjs` — Manual fail-closed staging migration and deploy runner (`migrate` / `deploy` only; no pass-through flags).
- `apps/anchor/drizzle.config.ts` — Drizzle Kit configuration (SQLite dialect, schema at `src/lib/server/db/schema.ts`, migrations at `apps/anchor/drizzle`).
- `apps/anchor/src/lib/server/db/` — Server-only Drizzle D1 schema and client factory (`createDb`, `getDb` reading `env.DB` from `cloudflare:workers`).
- `apps/anchor/scripts/worker-smoke.mjs` — Starts the built Worker under SvelteKit 3 `vite preview` (`@cloudflare/vite-plugin` / `workerd`) and verifies SSR locale responses and `404` internal path protection.
- `apps/anchor/scripts/db-integration.mjs` — Runs an isolated local D1 migration and real `workerd` Drizzle persistence/restart integration test using `apps/anchor/tests/db/probe-worker.ts`.
- `.github/workflows/ci.yml` — Linux CI workflow with SHA-pinned external Actions.
- `.env.example` — Placeholder-only environment template. Never commit real credentials, account IDs, database UUIDs, or local state.

## Environments

`ANCHOR_ENV` defaults safely to `development` when unset or empty. Vite's `NODE_ENV=production` / build mode `production` never selects Anchor's remote production environment.

| Environment | `ANCHOR_ENV` | Worker | D1 database | Status |
| --- | --- | --- | --- | --- |
| Development | unset / `development` | `anchor-local-smoke` | `anchor-local-db` (synthetic UUID, `.cloudflare/state`) | Active safe default |
| Test | `test` | `anchor-db-integration-fixture` | Isolated temp dir per run (`os.tmpdir()`) | Active in `bun run test:db` |
| Staging | `staging` | `anchor-staging` | `anchor-staging-db` (real UUID via `ANCHOR_STAGING_D1_DATABASE_ID`) | Provisioned & validated (PR #8) |
| Production | `production` | `anchor-production` | `anchor-production-db` | **Reserved and blocked** (not provisioned) |

## Local verification commands

Run from the repository root in this order (build must precede Worker smoke):

```sh
bun install --frozen-lockfile
bun run check
bun run test
bun run build
bun run test:e2e
bun run test:worker
bun run test:db
git diff --check
```

Database and staging workflow commands:

```sh
bun run db:generate       # Generate versioned SQL migrations from apps/anchor/src/lib/server/db/schema.ts
bun run db:migrate:local  # Apply pending migrations to shared local D1 state (.cloudflare/state)
bun run test:db           # Apply migrations twice and verify Drizzle CRUD + restart persistence in isolated workerd state
bun run db:migrate:staging  # Manual remote migration (requires ANCHOR_ENV=staging + real ANCHOR_STAGING_D1_DATABASE_ID)
bun run deploy:staging      # Manual build + Worker config verification + remote deploy to anchor-staging
```

### Manual staging migration and deployment workflow

1. Authenticate outside Git (`wrangler login` or authorized local Cloudflare session) and verify the intended account.
2. Export `ANCHOR_ENV=staging`, `CLOUDFLARE_ACCOUNT_ID=<32-char-hex-account-id>`, and `ANCHOR_STAGING_D1_DATABASE_ID=<staging-uuid>` only in your local session (never commit real IDs or tokens; see `.env.example`). Both `db:migrate:staging` and `deploy:staging` fail closed without explicit `ANCHOR_ENV=staging` and perform a read-only `wrangler d1 list --json` check against that account to confirm the UUID belongs to `anchor-staging-db` before migrating or deploying.
3. Review generated SQL in `apps/anchor/drizzle/` and verify it locally with `bun run db:migrate:local` and `bun run test:db`.
4. Run `bun run db:migrate:staging` explicitly (no auto-migrate on startup, no `drizzle-kit push`, no CI auto-deploy).
5. Run `bun run deploy:staging`, which rebuilds with `ANCHOR_ENV=staging`, verifies `worker.config.json` matches the validated staging Worker name and D1 ID, wraps the built Worker with the staging-only admission gate (`staging-gate.mjs`), enforces `assets.run_worker_first: true` and `preview_urls: false`, and deploys to the provisional `workers.dev` URL. Re-verify gate enforcement, secret bindings, and Preview URL settings after every authorized deployment ([ADR-006](docs/adr/006.md)). Note that `workers_dev: true` on future deploys may re-enable the route.
6. Production commands are intentionally **not implemented** and `ANCHOR_ENV=production` fails closed. Destructive migrations require separate maintainer approval, a pre-migration restore point/backup plan, verified restoration steps, and coordinated Worker rollback planning (rolling back Worker code does not roll back D1 schema/data).

- `bun run check` runs Biome on supported JS/TS/JSON/CSS files (`**/*.svelte` excluded) and `svelte-check` on Svelte and TypeScript files.
- `bun run test:e2e` runs Playwright Chromium against a fresh `vite preview` server (`reuseExistingServer: false`). It sets `ANCHOR_DISABLE_PLATFORM_PROXY=1` for local Windows compatibility where `workerd` spawning previously failed; production builds keep `@sveltejs/adapter-cloudflare` unchanged.
- `bun run test:worker` runs the built Cloudflare Worker locally via SvelteKit 3's `vite preview` (`@cloudflare/vite-plugin` / `workerd`) without `ANCHOR_DISABLE_PLATFORM_PROXY`, verifying HTTP `200`, `<html lang="...">`, and expected SSR copy for `/?lang=en` and `/?lang=es` plus HTTP `404` (no leaked content) for internal paths (`/_worker.js`, `/wrangler.json`, `/wrangler.jsonc`, `/cloudflare.config.ts`, `/_headers`, `/.assetsignore`, `/package.json`, `/src/app.html`).
- `bun run test:db` allocates a fresh temporary directory, applies generated Drizzle migrations twice against local D1 (`--local --persist-to`), inserts/reads/updates a synthetic record through Drizzle in `workerd`, restarts `workerd` against the same persisted state, verifies persistence, and cleans up all test-owned temporary files.

## Continuous integration

[`.github/workflows/ci.yml`](.github/workflows/ci.yml) runs on pull requests targeting `main` and pushes to `main` (`ubuntu-latest`, `permissions: contents: read`, `persist-credentials: false`, SHA-pinned Actions, Node `22.24.0`, Bun `1.4.4`):

| Job | Name | Purpose |
| --- | --- | --- |
| `quality` | `Quality (check, test, build)` | Frozen install, Biome + `svelte-check`, Vitest unit tests, and production Cloudflare adapter build |
| `e2e` | `Chromium E2E` | Lockfile-resolved Playwright Chromium install, fresh `vite preview` E2E suite, and 7-day diagnostic artifact upload (`playwright-diagnostics`) |
| `worker-smoke` | `Worker Smoke (Wrangler)` | Production Cloudflare adapter build and real local Worker SSR smoke test under Wrangler/`workerd` |

## Documentation

- [Product scope](docs/PROJECT_CONTEXT.md)
- [Project status](docs/PROJECT_STATUS.md)
- [Target architecture](docs/ARCHITECTURE.md)
- [Technology decisions](docs/TECH_STACK.md)
- [Release targets](docs/ROADMAP.md)
- [Development workflow](docs/DEVELOPMENT_STANDARDS.md)
- [Agent task format](docs/PROMPT_CONVENTIONS.md)
- [Public repository policy](docs/SECURITY.md)
- [Initial threat model](docs/THREAT_MODEL.md)
- [Conceptual data model](docs/DATA_MODEL.md)
- [Changelog](CHANGELOG.md)
- [ANCHOR-INIT-001 | Foundations](docs/tasks/ANCHOR-INIT-001.md)
- [ANCHOR-OPS-001 | Continuous integration](docs/tasks/ANCHOR-OPS-001.md)
- [ANCHOR-DOCS-001 | Foundation documentation audit](docs/tasks/ANCHOR-DOCS-001.md)
- [ADR-001 | Product boundary](docs/adr/001.md)
- [ADR-002 | Workspace layout](docs/adr/002.md)
- [ADR-003 | Cloudflare infrastructure](docs/adr/003.md)
- [ADR-004 | Identity and persistence validation](docs/adr/004.md)
- [ADR-005 | SvelteKit 3 and exact version pinning](docs/adr/005.md)
- [ADR-006 | Staging Admission Gate and Exposure Policy](docs/adr/006.md)
