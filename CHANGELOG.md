# Changelog

## Unreleased

### Added
- Fail-closed database environment resolution and Wrangler config alignment (`apps/anchor/scripts/db-env.mjs`), manual staging runner (`apps/anchor/scripts/staging.mjs`), root/app scripts `db:migrate:staging` and `deploy:staging`, and unit tests (`apps/anchor/src/db-env.test.ts`) (`ANCHOR-DB-002`).
- Local-only Cloudflare D1 binding (`DB` with synthetic identifiers) in `apps/anchor/cloudflare.config.ts`, typed server-only Drizzle D1 module (`apps/anchor/src/lib/server/db/`) using `cloudflare:workers`, pinned `drizzle-orm@0.45.4`, `drizzle-kit@0.31.11`, and `@cloudflare/workers-types@5.20261216.1` (`ANCHOR-DB-001`).
- Synthetic `infrastructure_probe` schema, `apps/anchor/drizzle.config.ts`, initial generated migration (`apps/anchor/drizzle/0000_redundant_titanium_man.sql` and metadata), and root scripts `db:generate`, `db:migrate:local`, and `test:db`.
- Isolated real `workerd` D1 integration test (`apps/anchor/scripts/db-integration.mjs` and `apps/anchor/tests/db/probe-worker.ts`) wired into the Linux `worker-smoke` CI job, with verified Worker process exit before restart and unit tests in `apps/anchor/src/db-integration.test.ts`.

### Changed
- Updated `apps/anchor/cloudflare.config.ts` to resolve `ANCHOR_ENV` via `db-env.mjs` (safe default `development`, explicit `staging`, `production` blocked) and expanded `.env.example` with staging placeholders (`ANCHOR-DB-002`).
- Updated `README.md`, `docs/PROJECT_STATUS.md`, `docs/TECH_STACK.md`, `docs/SECURITY.md`, `docs/THREAT_MODEL.md`, `docs/adr/003.md`, and `docs/adr/004.md` to record merged `ANCHOR-DB-001` (PR #7, CI `50544549251`) and `ANCHOR-DB-002` environment isolation and staging validation (`ANCHOR-DB-002`).

### Changed
- Reconciled `apps/anchor/wrangler.jsonc` as a CLI-only local D1 migration config, removing the stale `.svelte-kit/cloudflare/_worker.js` entrypoint and `assets` block in favor of `cloudflare.config.ts`.
- Updated `README.md`, `docs/PROJECT_STATUS.md`, `docs/TECH_STACK.md`, `docs/adr/004.md`, and `docs/adr/005.md` to reflect the published `v0.1.0` baseline and `ANCHOR-DB-001` local D1 validation status.

## [0.1.0] - 2026-12-18

### Added
- Project scope, architecture decisions, contribution workflow, and foundation task specifications (`ANCHOR-INIT-001`, `ANCHOR-OPS-001`, `ANCHOR-DOCS-001`, `ANCHOR-SEC-001`, `ANCHOR-SEC-002`).
- Local Bun workspace and `apps/anchor` bilingual SvelteKit/Svelte 5/Tailwind v4/Cloudflare adapter shell with Biome, `svelte-check`, Vitest, and Playwright smoke tests (`ANCHOR-INIT-001`, merged in PR #1 at `07eb2f0`).
- GitHub Actions CI workflow (`.github/workflows/ci.yml`) with SHA-pinned actions, `quality`, `e2e`, and Linux `worker-smoke` jobs plus `apps/anchor/scripts/worker-smoke.mjs`, lifecycle regression tests, and `.gitattributes` (`ANCHOR-OPS-001`, merged in PR #2 at `3bcb779`).
- Foundation security and release-readiness audit report (`docs/audits/ANCHOR-SEC-001.md`) and follow-up task specification (`docs/tasks/ANCHOR-SEC-002.md`) (`ANCHOR-SEC-001`, merged in PR #4 at `0b2c3f0`).

### Changed
- Reconciled `README.md`, `AGENTS.md`, `docs/DEVELOPMENT_STANDARDS.md`, `docs/PROJECT_STATUS.md`, and `docs/TECH_STACK.md` with the verified 0.1.0 foundation baseline, CI evidence, and known tooling limitations (`ANCHOR-DOCS-001`, merged in PR #3 at `6580c89`).
- Migrated `apps/anchor` to SvelteKit `3.5.3`, `@sveltejs/adapter-cloudflare` `10.0.1`, `vite` `8.4.4`, `@sveltejs/vite-plugin-svelte` `7.3.3`, `typescript` `7.1.2`, `@sveltejs/ts-content-mapper` `0.2.1`, and `vitest` `5.1.2` with exact version pins, `#lib` subpath imports, automated Worker `404` internal asset exposure checks, and rollback plan (`ANCHOR-SEC-002`, [ADR-005](docs/adr/005.md), merged in PR #5 at `cb7e951`). `bun audit` reduced from 12 findings to 0.
