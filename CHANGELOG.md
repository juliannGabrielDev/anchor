# Changelog

## Unreleased

## [0.1.0] - 2026-12-18

### Added
- Project scope, architecture decisions, contribution workflow, and foundation task specifications (`ANCHOR-INIT-001`, `ANCHOR-OPS-001`, `ANCHOR-DOCS-001`, `ANCHOR-SEC-001`, `ANCHOR-SEC-002`).
- Local Bun workspace and `apps/anchor` bilingual SvelteKit/Svelte 5/Tailwind v4/Cloudflare adapter shell with Biome, `svelte-check`, Vitest, and Playwright smoke tests (`ANCHOR-INIT-001`, merged in PR #1 at `07eb2f0`).
- GitHub Actions CI workflow (`.github/workflows/ci.yml`) with SHA-pinned actions, `quality`, `e2e`, and Linux `worker-smoke` jobs plus `apps/anchor/scripts/worker-smoke.mjs`, lifecycle regression tests, and `.gitattributes` (`ANCHOR-OPS-001`, merged in PR #2 at `3bcb779`).
- Foundation security and release-readiness audit report (`docs/audits/ANCHOR-SEC-001.md`) and follow-up task specification (`docs/tasks/ANCHOR-SEC-002.md`) (`ANCHOR-SEC-001`, merged in PR #4 at `0b2c3f0`).

### Changed
- Reconciled `README.md`, `AGENTS.md`, `docs/DEVELOPMENT_STANDARDS.md`, `docs/PROJECT_STATUS.md`, and `docs/TECH_STACK.md` with the verified 0.1.0 foundation baseline, CI evidence, and known tooling limitations (`ANCHOR-DOCS-001`, merged in PR #3 at `6580c89`).
- Migrated `apps/anchor` to SvelteKit `3.5.3`, `@sveltejs/adapter-cloudflare` `10.0.1`, `vite` `8.4.4`, `@sveltejs/vite-plugin-svelte` `7.3.3`, `typescript` `7.1.2`, `@sveltejs/ts-content-mapper` `0.2.1`, and `vitest` `5.1.2` with exact version pins, `#lib` subpath imports, automated Worker `404` internal asset exposure checks, and rollback plan (`ANCHOR-SEC-002`, [ADR-005](docs/adr/005.md), merged in PR #5 at `cb7e951`). `bun audit` reduced from 12 findings to 0.
