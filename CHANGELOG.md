# Changelog

## Unreleased

### Added
- Project scope, architecture decisions, contribution workflow and first implementation task.
- Local Bun workspace and `apps/anchor` bilingual SvelteKit/Svelte 5/Tailwind v4/Cloudflare adapter shell with Biome, `svelte-check`, Vitest, and Playwright smoke tests (`ANCHOR-INIT-001`, merged in PR #1 at `07eb2f0`).
- GitHub Actions CI workflow (`.github/workflows/ci.yml`) with SHA-pinned actions, `quality`, `e2e`, and Linux `worker-smoke` (Wrangler/workerd) jobs plus pinned `wrangler@4.176.0` and `apps/anchor/wrangler.jsonc` (`ANCHOR-OPS-001`, pending review/CI).