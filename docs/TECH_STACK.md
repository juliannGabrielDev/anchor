# Technology decisions

| Area | Choice | Verification |
| --- | --- | --- |
| Application | SvelteKit, Svelte 5, strict TypeScript, Tailwind v4 | Build with Cloudflare adapter |
| Tooling | Bun workspaces, Biome, Svelte checks | Frozen install and root check |
| Tests | Vitest and Playwright | Unit tests and bilingual browser flow |
| Infrastructure | Workers, Wrangler, D1 | Isolated staging and measured usage |
| Candidates | Drizzle, Better Auth and OAuth Provider | ADR-004 proof before adoption |

Record actual versions from the lockfile when implemented.