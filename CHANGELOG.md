# Changelog

## Unreleased

### Added
- Project scope, architecture decisions, contribution workflow, and task specifications (`ANCHOR-INIT-001`, `ANCHOR-OPS-001`, `ANCHOR-DOCS-001`).
- Local Bun workspace and `apps/anchor` bilingual SvelteKit/Svelte 5/Tailwind v4/Cloudflare adapter shell with Biome, `svelte-check`, Vitest, and Playwright smoke tests (`ANCHOR-INIT-001`, merged in PR #1 at `07eb2f0`).
- GitHub Actions CI workflow (`.github/workflows/ci.yml`) with SHA-pinned actions, `quality`, `e2e`, and Linux `worker-smoke` (Wrangler/`workerd`) jobs plus pinned `wrangler@4.176.0`, `apps/anchor/wrangler.jsonc`, `apps/anchor/scripts/worker-smoke.mjs`, lifecycle regression tests, and `.gitattributes` (`ANCHOR-OPS-001`, merged in PR #2 at `3bcb779`).

### Changed
- Reconciled `README.md`, `AGENTS.md`, `docs/DEVELOPMENT_STANDARDS.md`, `docs/PROJECT_STATUS.md`, and `docs/TECH_STACK.md` with the verified 0.1.0 foundation baseline, CI evidence, and known tooling limitations (`ANCHOR-DOCS-001`, merged in PR #3 at `6580c89`).
- Recorded foundation security and release-readiness audit (`ANCHOR-SEC-001`, merged in PR #4 at `0b2c3f0`).
- Migrated `apps/anchor` to SvelteKit `3.5.3`, `@sveltejs/adapter-cloudflare` `10.0.1`, `vite` `8.4.4`, `@sveltejs/vite-plugin-svelte` `7.3.3`, `typescript` `7.1.2`, `@sveltejs/ts-content-mapper` `0.2.1`, and `vitest` `5.1.2` with exact version pins and rollback plan (`ANCHOR-SEC-002`, [ADR-005](docs/adr/005.md), pending review). `bun audit` reduced from 12 findings to 0.
