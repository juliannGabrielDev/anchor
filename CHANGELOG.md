# Changelog

## Unreleased

### Added
- Project scope, architecture decisions, contribution workflow, and task specifications (`ANCHOR-INIT-001`, `ANCHOR-OPS-001`, `ANCHOR-DOCS-001`).
- Local Bun workspace and `apps/anchor` bilingual SvelteKit/Svelte 5/Tailwind v4/Cloudflare adapter shell with Biome, `svelte-check`, Vitest, and Playwright smoke tests (`ANCHOR-INIT-001`, merged in PR #1 at `07eb2f0`).
- GitHub Actions CI workflow (`.github/workflows/ci.yml`) with SHA-pinned actions, `quality`, `e2e`, and Linux `worker-smoke` (Wrangler/`workerd`) jobs plus pinned `wrangler@4.176.0`, `apps/anchor/wrangler.jsonc`, `apps/anchor/scripts/worker-smoke.mjs`, lifecycle regression tests, and `.gitattributes` (`ANCHOR-OPS-001`, merged in PR #2 at `3bcb779`).

### Changed
- Reconciled `README.md`, `AGENTS.md`, `docs/DEVELOPMENT_STANDARDS.md`, `docs/PROJECT_STATUS.md`, and `docs/TECH_STACK.md` with the verified 0.1.0 foundation baseline, CI evidence, and known tooling limitations (`ANCHOR-DOCS-001`, merged in PR #3 at `6580c89`).
- Recorded foundation security and release-readiness audit task (`ANCHOR-SEC-001`, pending independent review).
