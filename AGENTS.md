# Anchor contributor instructions

Read `docs/PROJECT_STATUS.md`, `docs/PROJECT_CONTEXT.md`, `docs/DEVELOPMENT_STANDARDS.md`, and the assigned task before editing. Check the current branch, `git status`, and applicable ADRs. Preserve unrelated work. Ask before resolving conflicts with existing changes.

- Work on one `ANCHOR-TYPE-NNN` task per branch (branched from a clean, updated `main`). Use English for code, documentation, and prompts. Discuss decisions with the maintainer in Spanish.
- Keep application code inside `apps/anchor` and server-only logic in `src/lib/server`. Use strict TypeScript and the root Bun lockfile (`bun.lock`). Never initialize over the repository root or replace these instructions.
- Respect the public repository boundary in `docs/SECURITY.md`. Never publish private notes, credentials, cookies, tokens, or local state.
- For GitHub Actions changes, keep `permissions: contents: read`, `persist-credentials: false`, bounded job timeouts, and full commit SHA pins for external Actions.
- Record changed behavior and verification in the relevant docs. Distinguish planned work from observed results. Leave merge, branch-protection, and release status to the reviewer/maintainer.
- Report failures, skipped checks, and remaining risks. Stop for independent review before committing, pushing, deploying, or creating a release.
- Root verification commands (run in order; `build` before `test:worker`): `bun install --frozen-lockfile`, `bun run check`, `bun run test`, `bun run build`, `bun run test:e2e`, `bun run test:worker`, and `git diff --check`.
- Biome `1.9.4` checks supported JS/TS/JSON/CSS files; `**/*.svelte` files are excluded from Biome (to avoid its Svelte `$props()` panic) and verified by `svelte-check`.
- Playwright uses `ANCHOR_DISABLE_PLATFORM_PROXY=1` on `vite preview` for local Windows compatibility; production `@sveltejs/adapter-cloudflare` behavior must stay intact, and `worker-smoke` must run without that override.
