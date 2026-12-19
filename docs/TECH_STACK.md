# Technology decisions

| Area | Choice | Verification |
| --- | --- | --- |
| Application | SvelteKit, Svelte 5, strict TypeScript, Tailwind v4 | Build with Cloudflare adapter |
| Tooling | Bun workspaces, Biome, Svelte checks | Frozen install and root check |
| Tests | Vitest and Playwright | Unit tests and bilingual browser flow |
| Infrastructure | Workers, Wrangler, D1 | Isolated staging and measured usage |
| Candidates | Drizzle, Better Auth and OAuth Provider | ADR-004 proof before adoption |

Record actual versions from the lockfile when implemented.

### Observed local versions (`bun.lock`, `ANCHOR-INIT-001`)

- Bun `1.4.4` (workspace runtime)
- `@sveltejs/kit` `2.70.4`
- `svelte` `5.61.1`
- `@sveltejs/adapter-cloudflare` `5.1.0`
- `tailwindcss` / `@tailwindcss/vite` `4.3.5`
- `typescript` `5.9.3`
- `vite` `6.4.6`
- `@biomejs/biome` `1.9.4`
- `svelte-check` `4.8.1`
- `vitest` `3.2.7`
- `@playwright/test` `1.66.1`
- `wrangler` `4.176.0` (pinned direct devDependency for local Worker smoke testing)

### CI runtime pins (`.github/workflows/ci.yml`)

- Runner: `ubuntu-latest`
- Node.js: `22.24.0`
- Bun: `1.4.4`