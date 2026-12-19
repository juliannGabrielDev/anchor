# Anchor contributor instructions

Read docs/PROJECT_STATUS.md, docs/PROJECT_CONTEXT.md, docs/DEVELOPMENT_STANDARDS.md and the assigned task before editing. Check the current branch, git status and applicable ADRs. Preserve unrelated work. Ask before resolving conflicts with existing changes.

- Work on one ANCHOR-TYPE-NNN per branch. Use English for code, documentation and prompts. Discuss decisions with the maintainer in Spanish.
- For ANCHOR-INIT-001 follow docs/tasks/ANCHOR-INIT-001.md. Scaffold inside apps/anchor. Never initialize over the repository root or replace these instructions. Extend existing files in place.
- Keep server-only logic in src/lib/server. Use strict TypeScript and the root Bun lockfile. Validate locally before reporting completion.
- Respect the public repository boundary in docs/SECURITY.md. Never publish private notes, credentials or local state.
- Record changed behavior and verification in the relevant docs. Distinguish planned work from observed results. Leave merge and release status to the reviewer.
- Report failures, skipped checks and remaining risks. Stop for independent review before committing, pushing, deploying or creating a release.
- Root verification commands: `bun install --frozen-lockfile`, `bun run check`, `bun run test`, `bun run build`, `bun run test:e2e`.
- Biome 1.9.4 checks supported JS/TS/JSON/CSS files; `*.svelte` files are excluded from Biome (to avoid its Svelte `$props()` panic) and verified by `svelte-check`.
- Playwright uses `ANCHOR_DISABLE_PLATFORM_PROXY=1` to bypass `workerd` emulation during local smoke tests; keep production adapter behavior intact.