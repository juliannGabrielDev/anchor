# Anchor

Centralized identity and single sign-on for first-party applications.

**Local foundation shell (unreleased)** · Target 0.1.0 · License pending

## Getting started

Read [AGENTS.md](AGENTS.md) and start with [ANCHOR-INIT-001](docs/tasks/ANCHOR-INIT-001.md) on a separate branch.

### Workspace layout

- `apps/anchor` — SvelteKit, Svelte 5, strict TypeScript, Tailwind v4, and `@sveltejs/adapter-cloudflare` bilingual preview shell.
- `.env.example` — Placeholder-only environment template. Never commit real credentials or local state.

### Local verification commands

Run from the repository root:

```sh
bun install --frozen-lockfile
bun run check
bun run test
bun run build
bun run test:e2e
```

Playwright sets `ANCHOR_DISABLE_PLATFORM_PROXY=1` when launching `vite preview` so local E2E smoke tests can run on environments where `workerd` cannot be spawned (e.g., restricted Windows/Node 26 setups). Standard builds still use `@sveltejs/adapter-cloudflare` unchanged.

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
- [ANCHOR-INIT-001 | Foundations](docs/tasks/ANCHOR-INIT-001.md)
- [ADR-001 | Product boundary](docs/adr/001.md)
- [ADR-002 | Workspace layout](docs/adr/002.md)
- [ADR-003 | Cloudflare infrastructure](docs/adr/003.md)
- [ADR-004 | Identity and persistence validation](docs/adr/004.md)