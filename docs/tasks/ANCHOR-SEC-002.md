# ANCHOR-SEC-002 | SvelteKit 3 migration

## Objective
Migrate Anchor's unreleased foundation from SvelteKit 2 to a supported, patched SvelteKit 3 release before the first prerelease. Preserve the existing bilingual shell, test coverage, Cloudflare Workers target, Bun workspace and release workflow. The maintainer explicitly approved the SvelteKit 3 migration.

## References and baseline
- Main baseline inspected: PR #3 merge 6580c899609af8b58ef7630e3dc739acf13c2057; verify the actual current main and status of ANCHOR-SEC-001.
- Current lockfile reported SvelteKit 2.70.4, adapter-cloudflare 5.1.0, Vite 6.4.6, TypeScript 5.9.3, Vitest 3.2.7, Wrangler 4.176.0; CI Node 22.24.0 and Bun 1.4.4. Verify actual resolved versions before modifying.
- Official migration guide: https://svelte.dev/docs/kit/migrating-to-sveltekit-3
- Official releases: https://github.com/sveltejs/kit/releases
- Security advisory: https://github.com/advisories/GHSA-3r8g-jcqq-3p5j (fixed in 3.1.1).
- SvelteKit 3.5.3 was the latest listed stable release checked on 2026-12-18. Prefer it or a newer verified stable patched 3.x release available at implementation time. Record the actual pinned version, peer requirements and release/advisory references.
- Cloudflare adapter 10 changes the deployment configuration from Wrangler config to cloudflare.config.ts. Prefer a supported patched SvelteKit-3-compatible adapter that retains the approved Wrangler workflow if its requirements can be satisfied. Verify actual adapter versions/security advisories and peer dependencies; do not select an affected release only to preserve tooling. If changing the Cloudflare CLI/config architecture is truly required, report the reason and implementation impact separately for maintainer review. Do not deploy.

## Workflow
Read AGENTS.md, architecture, TECH_STACK, security findings, task history, manifest and bun.lock. Preserve the SEC-001 audit branch and all local changes. Prefer starting from updated clean main after the audit correction is integrated; if SEC-001 remains uncommitted, use a separate local worktree/branch from verified main, with no reset, stash, overwrite or deletion of existing work. Branch: chore/anchor-sec-002.

## Required migration
1. Inventory relevant breaking changes and affected files. Check the most recent 2.x warnings as recommended by the official migration guide. Use the official migration tool if helpful after verifying/pinning its version and reviewing its proposed edits; do not blindly accept unrelated code changes.
2. Resolve a compatible dependency set. The official guide lists minimum Node 22.17, TypeScript 6, Svelte 5.57.1, Vite 8.0.12 and @sveltejs/vite-plugin-svelte 7. Keep Node 22.24.0 and Bun 1.4.4 if compatible. Update the Cloudflare adapter and only related dependencies as actually needed (including Tailwind Vite integration and Vitest where required). Review peer constraints, engines, advisory ranges and lockfile diff. Use exact verified stable versions for changed direct dependencies, retain unrelated tooling, and do not add overrides that hide incompatible peers.
3. Move configuration from svelte.config.js into the SvelteKit Vite plugin. Remove the obsolete configuration file after migration and update package scripts, TS configuration and type imports according to the guide. Migrate $lib imports to #lib with package imports and explicit extensions as required. Preserve strict TypeScript, server-only boundaries, current component behavior and no experimental remote functions. Keep route and locale semantics unchanged.
4. Verify Cloudflare build/preview and Worker artifact layout using the selected adapter's actual output. Adapt local Wrangler config and smoke script only where required. Preserve local-only loopback binding, bounded process-group cleanup, Windows compatibility, CI fresh-preview isolation, and normal production adapter behavior. Reassess the preview-only platform workaround against the new adapter; use a supported mechanism or remove it only if demonstrated unnecessary. Never replace the real-Worker test with a Vite-only check. Verify the actual HTTP behavior for internal Worker/config files on the local generated Worker and retain regression coverage for non-exposure. Do not provision cloud resources or use production credentials.
5. Preserve the 14 existing unit tests and 4 Chromium E2E scenarios (cookie persistence, explicit URL precedence in both directions, preserved query/hash, accessible language switch), plus both real Worker SSR locales. Adjust tests only for supported migration APIs or additional coverage, without weakening assertions. Keep CI job names, security permissions and immutable Action pins unless a compatible version update is genuinely required.
6. Evaluate the Tinypool advisories GHSA-5gmw-xhrv-c9v3 and GHSA-85c8-ppgw-ccpr in the resulting dependency graph. If the required Vitest upgrade removes the affected package or resolves both advisories, provide lockfile evidence. If they remain, record a focused follow-up rather than forcing an incompatible transitive override. Re-run the dependency audit; reconcile advisory counts and document the specific resolved/remaining findings. Preserve existing audit historical evidence.
7. Update TECH_STACK.md, README.md, AGENTS.md where commands change, ARCHITECTURE.md, PROJECT_STATUS.md, CHANGELOG.md (Unreleased), and an ADR documenting the major migration decision, justification, compatibility evidence and rollback plan. Add docs/tasks/ANCHOR-SEC-002.md. Treat D1 and Better Auth as unimplemented and conditional. No unrelated design changes, auth, OIDC, D1, licensing, deployment or release.

## Validation
Run bun install --frozen-lockfile, bun run check, bun run test, bun run build, bun run test:e2e, bun run test:worker, the supported dependency audit, and git diff --check. Verify the resolved versions/peer requirements, SSR content, URL/cookie persistence, Worker/config HTTP non-exposure, cleanup after failure and no untracked generated files or secrets. Record local failures, skipped checks and platform limitations accurately.

## Deliverables and stop condition
Provide a concise migration report, exact versions before/after, changed files and breaking-change resolutions, full validation evidence, advisory delta, remaining risks, rollback plan and proposed commit. Stop before commit/push for Dante's independent review. After approval publish a PR, verify all three CI jobs on its current head, and obtain maintainer approval before squash merge. Reconcile the final foundation audit against the new main before tagging v0.1.0.

Suggested commit: chore: migrate Anchor to SvelteKit 3 (ANCHOR-SEC-002)

