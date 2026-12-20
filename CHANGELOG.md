# Changelog

## Unreleased

### Added
- Staging-only Worker admission gate (`apps/anchor/scripts/staging-gate.mjs`) using built-in Web Crypto APIs and native constant-time comparison (`crypto.subtle.timingSafeEqual` on Workers / `node:crypto` under Node; Basic Auth with `ANCHOR_STAGING_BASIC_PASSWORD` + dedicated `X-Anchor-Staging-Token` with `ANCHOR_STAGING_SERVICE_TOKEN`, fail-closed `503` on missing/invalid secrets, `Cache-Control: private, no-store` on all responses) (`ANCHOR-SEC-004`).
- Unit tests (`apps/anchor/src/staging-gate.test.ts`), real `workerd` built-artifact integration smoke (`apps/anchor/scripts/staging-gate-smoke.mjs`, `bun run test:staging-gate`, wired into `.github/workflows/ci.yml`), and `assertStagingWranglerConfig` guard in `apps/anchor/scripts/db-env.mjs` (`ANCHOR-SEC-004`).
- `docs/adr/006.md` (`ADR-006 | Staging Admission Gate and Exposure Policy`, verified live on `anchor-staging` version `f866eaba` with Preview URLs disabled) (`ANCHOR-SEC-004`).

### Changed
- Updated `apps/anchor/scripts/staging.mjs` to wrap the built SvelteKit 3 entrypoint via a generated `staging-entry.mjs`, set `assets.run_worker_first: true` and `preview_urls: false` explicitly, and verify the final Wrangler config before deploying (`ANCHOR-SEC-004`).
- Expanded `docs/SECURITY.md` and `docs/THREAT_MODEL.md` with staging admission gate credential handling, incident rollback / deployment suspension rules, and shared-secret limitations; reconciled `README.md`, `docs/PROJECT_STATUS.md`, `docs/TECH_STACK.md`, and `docs/adr/003.md` for published `v0.2.0` (`ae9b154`, PR #9, CI `50555981442`) (`ANCHOR-SEC-004`).

## [0.2.0] - 2026-12-19

### Added
- Local-only Cloudflare D1 binding (`DB` with synthetic identifiers) in `apps/anchor/cloudflare.config.ts`, typed server-only Drizzle D1 module (`apps/anchor/src/lib/server/db/`) using `cloudflare:workers`, pinned `drizzle-orm@0.45.4`, `drizzle-kit@0.31.11`, and `@cloudflare/workers-types@5.20261216.1` (`ANCHOR-DB-001`, PR #7).
- Synthetic `infrastructure_probe` schema, `apps/anchor/drizzle.config.ts`, initial generated migration (`apps/anchor/drizzle/0000_redundant_titanium_man.sql` and metadata), and root scripts `db:generate`, `db:migrate:local`, and `test:db`.
- Isolated real `workerd` D1 integration test (`apps/anchor/scripts/db-integration.mjs` and `apps/anchor/tests/db/probe-worker.ts`) wired into the Linux `worker-smoke` CI job, with verified Worker process exit before restart and unit tests in `apps/anchor/src/db-integration.test.ts`.
- Fail-closed database environment resolution and Wrangler config alignment (`apps/anchor/scripts/db-env.mjs`), manual staging runner (`apps/anchor/scripts/staging.mjs`) with read-only Cloudflare D1 verification, root/app scripts `db:migrate:staging` and `deploy:staging`, and unit tests (`apps/anchor/src/db-env.test.ts`) (`ANCHOR-DB-002`, PR #8).
- Release-readiness audit report `docs/audits/ANCHOR-SEC-003.md` (**GO** for `v0.2.0` Core Infrastructure prerelease only; notes 1 moderate dev-only `esbuild` advisory `GHSA-67mh-4wv8-2f99` via `drizzle-kit`).

### Changed
- Reconciled `apps/anchor/wrangler.jsonc` as a CLI-only local D1 migration config, removing the stale `.svelte-kit/cloudflare/_worker.js` entrypoint and `assets` block in favor of `cloudflare.config.ts`.
- Updated `apps/anchor/cloudflare.config.ts` to resolve `ANCHOR_ENV` via `db-env.mjs` (safe default `development`, explicit `staging`, `production` blocked), disabled adapter persistence in `ANCHOR_ENV=test` (`apps/anchor/vite.config.ts`), and expanded `.env.example` with staging placeholders (`ANCHOR-DB-002`).
- Reconciled `README.md`, `docs/PROJECT_STATUS.md`, `docs/TECH_STACK.md`, `docs/SECURITY.md`, `docs/THREAT_MODEL.md`, `docs/adr/003.md`, `docs/adr/004.md` (kept `Conditional`), and `docs/adr/005.md` (`Accepted`), and aligned `apps/anchor/package.json` version to `0.2.0`.

## [0.1.0] - 2026-12-18

### Added
- Project scope, architecture decisions, contribution workflow, and foundation task specifications (`ANCHOR-INIT-001`, `ANCHOR-OPS-001`, `ANCHOR-DOCS-001`, `ANCHOR-SEC-001`, `ANCHOR-SEC-002`).
- Local Bun workspace and `apps/anchor` bilingual SvelteKit/Svelte 5/Tailwind v4/Cloudflare adapter shell with Biome, `svelte-check`, Vitest, and Playwright smoke tests (`ANCHOR-INIT-001`, merged in PR #1 at `07eb2f0`).
- GitHub Actions CI workflow (`.github/workflows/ci.yml`) with SHA-pinned actions, `quality`, `e2e`, and Linux `worker-smoke` jobs plus `apps/anchor/scripts/worker-smoke.mjs`, lifecycle regression tests, and `.gitattributes` (`ANCHOR-OPS-001`, merged in PR #2 at `3bcb779`).
- Foundation security and release-readiness audit report (`docs/audits/ANCHOR-SEC-001.md`) and follow-up task specification (`docs/tasks/ANCHOR-SEC-002.md`) (`ANCHOR-SEC-001`, merged in PR #4 at `0b2c3f0`).

### Changed
- Reconciled `README.md`, `AGENTS.md`, `docs/DEVELOPMENT_STANDARDS.md`, `docs/PROJECT_STATUS.md`, and `docs/TECH_STACK.md` with the verified 0.1.0 foundation baseline, CI evidence, and known tooling limitations (`ANCHOR-DOCS-001`, merged in PR #3 at `6580c89`).
- Migrated `apps/anchor` to SvelteKit `3.5.3`, `@sveltejs/adapter-cloudflare` `10.0.1`, `vite` `8.4.4`, `@sveltejs/vite-plugin-svelte` `7.3.3`, `typescript` `7.1.2`, `@sveltejs/ts-content-mapper` `0.2.1`, and `vitest` `5.1.2` with exact version pins, `#lib` subpath imports, automated Worker `404` internal asset exposure checks, and rollback plan (`ANCHOR-SEC-002`, [ADR-005](docs/adr/005.md), merged in PR #5 at `cb7e951`). `bun audit` reduced from 12 findings to 0.
