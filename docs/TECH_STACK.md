# Technology decisions

| Area | Choice | Status / verification |
| --- | --- | --- |
| Application | SvelteKit, Svelte 5, strict TypeScript, Tailwind v4 | Implemented in `apps/anchor`; built with `@sveltejs/adapter-cloudflare` |
| Tooling | Bun workspaces, Biome, `svelte-check` | Implemented; frozen install and `bun run check` pass locally and in CI |
| Tests | Vitest and Playwright (Chromium) | Implemented; unit tests and bilingual E2E flow pass locally and in CI |
| Worker smoke | Cloudflare `vite preview` (`@cloudflare/vite-plugin` / `workerd`) | Implemented via `apps/anchor/scripts/worker-smoke.mjs` and `apps/anchor/cloudflare.config.ts` |
| Infrastructure | Cloudflare Workers, Wrangler, D1 | Local-only D1 binding `DB` verified (`ANCHOR-DB-001`, PR #7); `anchor-staging` / `anchor-staging-db` validated (`ANCHOR-DB-002`, PR #8, CI `50554123824`; `v0.2.0` published at `ae9b154`, CI `50555981442`); staging-only Worker admission gate (`staging-gate.mjs`, native `timingSafeEqual`, `assets.run_worker_first: true`, `preview_urls: false`) deployed and verified on `anchor-staging` (`f866eaba`, `ANCHOR-SEC-004`, [ADR-006](adr/006.md)); Cloudflare Access rejected for `v0.3.0` (Zero Trust requires payment details); production remains reserved/unprovisioned |
| Database / ORM | Drizzle ORM, Drizzle Kit | Local-only validation merged (`ANCHOR-DB-001`, PR #7, CI `50544549251`); remote staging D1 migration and persistence via administrative queries verified (`ANCHOR-DB-002`, PR #8, CI `50554123824`); Drizzle CRUD inside the deployed Worker and Better Auth/OIDC remain pending (`ADR-004` stays `Conditional`) |
| Candidates | Better Auth, OAuth Provider | Conditional (ADR-004); require staging proof before adoption |

## Implemented versions (from `bun.lock` and manifests)

- Bun `1.4.4` (workspace runtime)
- `@sveltejs/kit` `3.5.3`
- `svelte` `5.61.1`
- `@sveltejs/adapter-cloudflare` `10.0.1`
- `@sveltejs/ts-content-mapper` `0.2.1`
- `@sveltejs/vite-plugin-svelte` `7.3.3`
- `tailwindcss` / `@tailwindcss/vite` `4.3.5`
- `typescript` `7.1.2`
- `vite` `8.4.4`
- `@biomejs/biome` `1.9.4`
- `svelte-check` `4.8.1`
- `vitest` `5.1.2`
- `@playwright/test` `1.66.1`
- `wrangler` `4.176.0` (pinned direct `devDependency`)
- `@cloudflare/workers-types` `5.20261216.1` (pinned direct `devDependency`)
- `drizzle-orm` `0.45.4` (pinned runtime `dependency`)
- `drizzle-kit` `0.31.11` (pinned direct `devDependency`)

## CI runtime pins (`.github/workflows/ci.yml`)

- Runner: `ubuntu-latest`
- Node.js: `22.24.0`
- Bun: `1.4.4`
- External GitHub Actions pinned to full commit SHAs:
  - `actions/checkout@11d5960a326750d5838078e36cf38b85af677262` (`v4`)
  - `actions/setup-node@49933ea5288caeca8642d1e84afbd3f7d6820020` (`v4`)
  - `oven-sh/setup-bun@0c5077e51419868618aeaa5fe8019c62421857d6` (`v2`)
  - `actions/upload-artifact@ea165f8d65b6e75b540449e92b4886f43607fa02` (`v4`)

## Known tooling constraints

- **Biome `1.9.4` and `.svelte` files**: Biome panics on Svelte `$props()` syntax in `1.9.4`, so `biome.json` ignores `**/*.svelte`. Svelte files are checked by `svelte-check`.
- **Windows/Node 26 `workerd` history**: Local `vite preview` previously failed on Windows/Node `v26.13.1` with `Error: spawn UNKNOWN` when Miniflare spawned `workerd`. `apps/anchor/playwright.config.ts` sets `ANCHOR_DISABLE_PLATFORM_PROXY=1` for `vite preview` without altering the production adapter. After adding `compatibility_flags: ["nodejs_compat"]` and ephemeral port allocation in `wrangler.jsonc` / `worker-smoke.mjs`, `bun run test:worker` passed both locally (PR #2) and in Linux CI (`worker-smoke`).
