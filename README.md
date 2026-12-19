# Anchor

Centralized identity and single sign-on for first-party applications.

**v0.1.0 Foundations prerelease (prepared; not yet tagged or published)** · All 5 foundation tasks merged & CI green · License pending

## Prerequisites

- [Bun](https://bun.sh/) `1.4.4` (workspace package manager and script runner)
- Node.js `22.24.0` (used in CI alongside Bun; runs Wrangler `4.176.0` and the Worker smoke script)
- Git

No cloud credentials, Cloudflare account, or database are required for the 0.1.0 foundation.

## Getting started

```sh
git clone https://github.com/juliannGabrielDev/anchor.git
cd anchor
bun install --frozen-lockfile
bun run dev
```

Read [AGENTS.md](AGENTS.md), [PROJECT_STATUS.md](docs/PROJECT_STATUS.md), and [DEVELOPMENT_STANDARDS.md](docs/DEVELOPMENT_STANDARDS.md) before starting a new task branch.

## Workspace layout

- `apps/anchor` — SvelteKit, Svelte 5, strict TypeScript, Tailwind v4, and `@sveltejs/adapter-cloudflare` bilingual preview shell.
- `apps/anchor/wrangler.jsonc` — Minimal local-only Wrangler configuration for Worker smoke testing (no `account_id`, D1, or routes).
- `apps/anchor/scripts/worker-smoke.mjs` — Starts the built Worker under local Wrangler/`workerd` and verifies SSR locale responses.
- `.github/workflows/ci.yml` — Linux CI workflow with SHA-pinned external Actions.
- `.env.example` — Placeholder-only environment template. Never commit real credentials or local state.

## Local verification commands

Run from the repository root in this order (build must precede Worker smoke):

```sh
bun install --frozen-lockfile
bun run check
bun run test
bun run build
bun run test:e2e
bun run test:worker
git diff --check
```

- `bun run check` runs Biome on supported JS/TS/JSON/CSS files (`**/*.svelte` excluded) and `svelte-check` on Svelte and TypeScript files.
- `bun run test:e2e` runs Playwright Chromium against a fresh `vite preview` server (`reuseExistingServer: false`). It sets `ANCHOR_DISABLE_PLATFORM_PROXY=1` for local Windows compatibility where `workerd` spawning previously failed; production builds keep `@sveltejs/adapter-cloudflare` unchanged.
- `bun run test:worker` runs the built Cloudflare Worker locally via SvelteKit 3's `vite preview` (`@cloudflare/vite-plugin` / `workerd`) without `ANCHOR_DISABLE_PLATFORM_PROXY`, verifying HTTP `200`, `<html lang="...">`, and expected SSR copy for `/?lang=en` and `/?lang=es` plus HTTP `404` (no leaked content) for internal paths (`/_worker.js`, `/wrangler.json`, `/wrangler.jsonc`, `/cloudflare.config.ts`, `/_headers`, `/.assetsignore`, `/package.json`, `/src/app.html`).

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
