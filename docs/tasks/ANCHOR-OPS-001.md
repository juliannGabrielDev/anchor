# ANCHOR-OPS-001 | Continuous integration

## Objective
Establish reproducible Linux CI for the public Anchor repository. Verify the existing bilingual SvelteKit shell and the actual Cloudflare Worker runtime independently.

## Baseline
PR #1 is merged into main (merge commit 07eb2f0e6e917dc905ff616d0cc6259a4b199165). INIT-001 passed frozen installation, Biome and Svelte checks, 9 unit tests, normal Cloudflare build, 4 Chromium E2E tests and git diff --check locally. CI has not yet been verified. Local Playwright intentionally disables platform emulation because Windows workerd spawning failed.

## Instructions
Inspect AGENTS.md, the current main, docs/DEVELOPMENT_STANDARDS.md, docs/SECURITY.md, docs/PROJECT_STATUS.md, docs/TECH_STACK.md, package manifests, bun.lock, Svelte and Playwright configurations. Start from a clean, updated main and use chore/anchor-ops-001. Preserve uncommitted work and report conflicts.

Create docs/tasks/ANCHOR-OPS-001.md with this task and a GitHub Actions workflow for pull requests targeting main and pushes to main on Ubuntu.

- Use read-only contents permission, immutable full commit SHA pins for external Actions (verify the upstream source/version and annotate the version), and checkout with persist-credentials disabled.
- Select and document compatible exact Node and Bun versions. Install with bun install --frozen-lockfile. No unpinned tool downloads or dependency upgrades outside the task. Configure bounded job timeouts.
- Quality job: run bun run check, bun run test and bun run build with the normal production adapter and platform proxy workaround unset.
- Chromium E2E job: install the lockfile-resolved Playwright Chromium browser and its Linux dependencies. Run bun run test:e2e using the existing fresh preview server and no server reuse. Keep local Windows compatibility. Produce an HTML report in CI, retain traces and screenshots on failures, and upload diagnostics with bounded retention (7 days). Never upload cookies, tokens, environment files or private data.
- Separate Worker smoke job: build with the normal adapter (no ANCHOR_DISABLE_PLATFORM_PROXY), run the generated Worker locally on Linux using Wrangler/workerd, and verify actual HTTP responses for /?lang=en and /?lang=es (HTTP 200, expected language and rendered SSR content). Use a bounded readiness wait, fail on startup or assertion failure, and clean up the process. Inspect the adapter output and use the correct entry/config. If a directly declared Wrangler dependency or minimal local-only config is necessary, justify and pin it. No cloud credentials, production deployment or D1 resources. Never silently substitute vite preview for the Worker smoke test.
- Record verification commands and the known Windows limitation. Update PROJECT_STATUS.md to close INIT-001 using the verified merge SHA, with OPS-001 awaiting review/remote CI. Update README.md, CHANGELOG.md and TECH_STACK.md only as needed. Do not claim passing CI until observed.

## Validation
Run bun install --frozen-lockfile, bun run check, bun run test, bun run build, bun run test:e2e and git diff --check. Validate workflow structure and script syntax with available tools. Run the Worker smoke locally if possible; if Windows blocks it, report that exact limitation and leave the Linux CI check mandatory. Verify no secret or generated output is staged.

## Exclusions
No auth, database, real deployment, release, license, unrelated dependency modernization or UI redesign. Do not weaken OS security or skip any mandatory CI job.

## Completion
Report changed paths, tool versions and pins, test output, smoke assertion evidence or local blocker, workflow job names, and proposed commit. Stop before commit/push for independent review. After approval, publish a PR and verify every GitHub Actions job for the current head SHA before a squash merge.

Suggested commit: ci: establish Anchor validation workflow (ANCHOR-OPS-001)

