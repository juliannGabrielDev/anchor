# ANCHOR-INIT-001 | Foundations

Inspect the workspace, Git status and AGENTS.md. Preserve existing work and report conflicting changes before editing.

Prepare a local Bun workspace with apps/anchor using SvelteKit, Svelte 5, strict TypeScript, Tailwind v4 and the Cloudflare adapter. Add an accessible English/Spanish page with a language switch and original components. Keep branding temporary.

Add a lockfile and placeholder-only environment example. Extend the existing README, AGENTS.md and .gitignore in place. Configure Biome for supported files, Svelte type checking, Vitest and a Playwright language-switch smoke test.

Expose and run bun install --frozen-lockfile, bun run check, bun run test, bun run build and bun run test:e2e. Inspect Git status for unintended files. Report changed paths, command results, limitations and a proposed Conventional Commit.

Reserve CI for ANCHOR-OPS-001. Exclude database, auth, deployment, license and remote operations. Do not commit or push. Stop for independent review.

## Acceptance
Run from the repository root. Confirm that switching languages updates visible content and the document language. Exercise keyboard activation in Playwright. Include a meaningful Vitest test for locale selection. Report each check separately. Preserve all existing documentation.

Suggested commit: chore: bootstrap Anchor workspace (ANCHOR-INIT-001)