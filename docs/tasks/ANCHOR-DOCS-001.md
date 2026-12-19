# ANCHOR-DOCS-001 | Foundation documentation audit

## Objective
Reconcile repository documentation with the implemented and verified 0.1.0 foundation. Make setup, validation, architecture, contribution workflow and outstanding risks accurate and easy to follow. Keep all documentation in English.

## Verified baseline
- Repository: https://github.com/juliannGabrielDev/anchor
- INIT-001: PR #1 merged at 07eb2f0e6e917dc905ff616d0cc6259a4b199165.
- OPS-001: PR #2 merged at 3bcb77905f5f47738863c9cdae4a62fbe8918ebb.
- Reviewed OPS-001 head: a133e20b8ae242901535e41e78118cdb5401c193.
- PR CI: https://github.com/juliannGabrielDev/anchor/actions/runs/50431465057 — quality, Chromium E2E and Worker Smoke succeeded.
- Main CI: https://github.com/juliannGabrielDev/anchor/actions/runs/50431942924 — all three jobs succeeded.
- PR artifact metadata: playwright-diagnostics, artifact ID 17285899650, seven-day retention. Do not claim to have inspected the archive unless actually inspected.
- PR #2 reports 14 unit tests, 4 Chromium tests and two successful SSR locale responses from Wrangler locally. Recheck the actual CI logs before attributing those counts to CI.
- Node 22.24.0, Bun 1.4.4, Wrangler 4.176.0. Verify against the actual workflow and lockfile.
- No authentication, OIDC implementation, D1 schema, staging deployment, license or release exists yet.

## Instructions
Inspect AGENTS.md, current main, Git status and all existing docs, ADRs, task files, manifests, bun.lock, CI workflow, Wrangler configuration, Playwright configuration and worker smoke script. Start from a clean, updated main on docs/anchor-docs-001. Preserve unrelated work. Add this task as docs/tasks/ANCHOR-DOCS-001.md.

1. Update README.md: accurate project status, prerequisites, clone/install/dev instructions, all root validation commands in the correct order (build before Worker smoke), CI job descriptions and documentation links, including OPS-001 and this task. Distinguish the Vite preview used by Playwright from the actual local Worker verified by Wrangler. Do not require cloud credentials for the foundation.
2. Update AGENTS.md and docs/DEVELOPMENT_STANDARDS.md: remove obsolete first-task guidance where appropriate, include test:worker and the current validated workflow, preserve independent review, task branches, Conventional Commits, pinned Actions/read-only permissions, passing PR checks and squash merge. Do not claim unverified branch-protection settings.
3. Update docs/PROJECT_STATUS.md: mark INIT-001 and OPS-001 merged using actual PR, commit and CI evidence. Mark DOCS-001 implemented and awaiting review when done. Identify the next foundation release audit as pending. Keep current failures, mitigations and unknowns separate from resolved issues.
4. Update docs/TECH_STACK.md: verify versions and categorize implemented dependencies, approved infrastructure targets and conditional candidates. Note the historical Windows/Node 26 workerd failure, successful local Worker smoke reported in PR #2, successful Linux CI, and the existing Playwright-specific proxy workaround. Document the Biome 1.9.4 Svelte limitation and svelte-check coverage. Do not upgrade dependencies.
5. Review docs/ARCHITECTURE.md, PROJECT_CONTEXT.md, ROADMAP.md, DATA_MODEL.md and docs/adr/: distinguish the current shell from the target identity architecture; preserve approved decisions and conditional Drizzle/Better Auth evaluation. Keep roadmap and conceptual schema consistent; identify future ADRs as pending rather than inventing decisions.
6. Review SECURITY.md, THREAT_MODEL.md and PROMPT_CONVENTIONS.md for consistency with the actual public repo and CI controls. Describe planned security checks as planned; never claim authentication or a full security audit has already been performed.
7. Update CHANGELOG.md under Unreleased with the merged OPS-001 and documentation changes. Do not create a release entry or tag. Preserve historical task reports. Review all relative Markdown links, paths and commands for accuracy.

## Validation
- Verify referenced paths and relative Markdown links against the tracked repository and the new files, including anchors when feasible.
- Compare versions, CI steps, scripts and documented commands against the actual source.
- Run bun install --frozen-lockfile, bun run check, bun run test, bun run build, bun run test:e2e, bun run test:worker and git diff --check. Report exact results and any local blocker.
- Review the final diff and ensure it only changes documentation. No generated artifacts, credentials or private continuity notes.
- Provide changed files, a concise list of corrected inconsistencies, verification evidence and remaining risks. Stop before commit or push for independent review.

## Exclusions
Documentation-only task. No source, workflow, dependency, lockfile, configuration, license, deployment, schema, authentication, tag or release changes. If a real implementation defect is discovered, report it separately for a scoped follow-up task. Do not alter the approved roadmap or create new requirements without maintainer approval.

Suggested commit: docs: reconcile Anchor foundation documentation (ANCHOR-DOCS-001)

