# ANCHOR-DB-001 — Local D1 and Drizzle

## Objective

Implement the first deliverable of Anchor v0.2.0 (Core Infrastructure): a repeatable, local-only Cloudflare D1 migration workflow and a typed Drizzle database module, with evidence that data can be written, queried, updated and retained across a real Worker runtime restart.

This task is an infrastructure validation, not the introduction of Anchor's production identity schema.

## Verified baseline and working branch

- Repository: https://github.com/juliannGabrielDev/anchor
- Published Foundations prerelease: https://github.com/juliannGabrielDev/anchor/releases/tag/v0.1.0
- Verified `main` and release commit: `8e4a0b84578e71673b5e88ab6d9645034c9bfef6`
- Successful main CI: https://github.com/juliannGabrielDev/anchor/actions/runs/50440521420 (Quality, Chromium E2E, Worker Smoke).
- Branch: `feat/anchor-db-001`, from a clean, updated `main`.

Before editing, inspect the current branch, status, remote main and applicable contributor instructions. Preserve unrelated changes; report unexpected divergence or conflicts rather than resetting work. The recorded commit is a verified baseline, not an instruction to force-reset main.

Read `AGENTS.md`, `docs/PROJECT_STATUS.md`, `PROJECT_CONTEXT.md`, `ARCHITECTURE.md`, `TECH_STACK.md`, `ROADMAP.md`, `DEVELOPMENT_STANDARDS.md`, `DATA_MODEL.md`, `SECURITY.md`, `THREAT_MODEL.md` and ADR-003/004/005 under `docs/adr/`. Inspect the root and application manifests, Bun lockfile, Vite and Cloudflare configs, app types, Worker smoke script, gitignore and CI workflow.

## 1. Dependencies and database module

- Select compatible stable releases of `drizzle-orm` and `drizzle-kit`. Pin exact versions (no ranges or prerelease versions) in the appropriate application manifest, ORM as a runtime dependency and Kit as a development dependency. Update only the root `bun.lock` using Bun. Justify choices with compatibility evidence; do not perform unrelated upgrades.
- Retain SvelteKit 3, the existing Cloudflare adapter, Vite configuration, strict TypeScript, Bun workspaces and `#lib` imports unless a necessary change is demonstrated.
- Place database logic under `apps/anchor/src/lib/server/db/`. Create a small, typed module that initializes the Drizzle D1 driver (`drizzle-orm/d1`) with the D1 binding and schema. Keep the factory usable by the isolated integration fixture.
- Use a binding named `DB` and the SvelteKit 3-compatible access mechanism (`cloudflare:workers`), not the old `event.platform.env` API. Provide appropriate binding types; do not introduce unchecked casts or a mock database fallback.
- Keep schema, client access and database code server-only. Do not add client imports, public routes, or diagnostic HTTP endpoints to the application.

## 2. Cloudflare configuration and local isolation

- Configure a local-only D1 binding named `DB`, using the supported configuration for the existing SvelteKit 3 / `@sveltejs/adapter-cloudflare@10.0.1` stack. Use only synthetic local identifiers; no actual account ID, cloud database ID, remote binding, API token or login.
- Investigate `apps/anchor/wrangler.jsonc`: its current Worker entrypoint (`.svelte-kit/cloudflare/_worker.js`) predates SvelteKit 3, while the existing Worker smoke uses Vite preview with `.svelte-kit/output/server/index.js`. Reconcile this stale configuration if required. Preserve `cloudflare.config.ts` as the current application configuration; if an explicit CLI-only config is necessary, keep its purpose clear and avoid conflicting sources of truth.
- Confirm which installed Cloudflare CLI and options can migrate the exact local persistence directory used by the runtime. Prefer the current lockfile-resolved tooling; add or change tooling only when supported compatibility evidence requires it.
- Every migration/query command must explicitly select local data (`--local` where applicable). Never create, migrate, query, deploy to or otherwise touch a remote resource. Do not use `drizzle-kit push` as a substitute for versioned migrations.
- Maintain separate normal developer state and test-owned state. Reuse the same isolated persistence directory and D1 database identity during the integration test's migration and restart phases. Exclude all local database/state files, temporary fixtures and logs from Git as appropriate. Clean up only paths created by the test.

## 3. Schema and migration workflow

- Define one deliberately synthetic table, for example `infrastructure_probe` with a text primary key and non-null text value. No auth, identity or user fields. Adapt naming only if required by project conventions.
- Add a Drizzle Kit config scoped to `apps/anchor`, with SQLite dialect, explicit schema and migration output paths. Generate the first SQL migration from the TypeScript schema using Kit; retain the generated SQL and metadata/snapshots necessary to generate future migrations reproducibly. Do not hand-author a duplicate migration.
- Ensure the selected Cloudflare CLI can discover the generated migration layout. For nested output, use the supported migration pattern (e.g. Wrangler's `migrations_pattern`) or the equivalent supported option for the chosen CLI; verify against installed versions. Use the actual generated layout, not a guessed pattern.
- Drizzle Kit generates migrations; the Cloudflare CLI applies them to D1. Keep migration application explicit, not automatic during application startup.
- Expose convenient root commands (recommended names: `bun run db:generate`, `bun run db:migrate:local`, `bun run test:db`) delegating to the application workspace. If a justified naming difference is needed, document the actual commands. The local migration command should target developer-local state; the test must always target its own isolated state.
- Verify that generating again with the unchanged schema produces no additional migration. A repeat migration application must be a no-op according to the migration tracking mechanism, not a successful run that silently discovers zero migration files.

## 4. Real Worker integration test

Add a non-interactive, repeatable integration command. Use a real local Cloudflare Worker runtime (workerd) and D1 binding, not Node/Bun SQLite, mocked D1, or a host-only ORM test. An isolated test Worker/fixture is acceptable and preferred over adding a public route; it must reuse the actual server database module and schema and exercise the intended D1 driver. Demonstrate that the application itself still builds and passes its existing real Worker smoke with the binding configuration.

The integration test must automatically assert the following sequence and fail with a non-zero exit code on any mismatch:

1. Allocate a fresh, isolated local database/state directory (do not reuse developer data).
2. Apply the generated migration, confirm actual schema/migration discovery, and verify the migration is registered once.
3. Apply migrations again using the same mechanism and state; confirm no duplicate migration or schema error.
4. Start the real local Worker runtime and insert a synthetic record through Drizzle.
5. Read the exact inserted record through Drizzle, update its value, then read it again and assert the new value and unchanged identifier.
6. Stop the runtime and ensure it has exited. Restart it against the same database identity and persistence directory without recreating, reseeding or clearing the database.
7. Read the updated value again through Drizzle and assert that it survived the restart.
8. Stop all test-owned processes and clean only test-owned temporary state, including on failure.

Use bounded startup, request and shutdown timeouts. Do not weaken the existing process lifecycle and internal asset exposure checks. Keep fixtures private to the test workflow and use synthetic data only. Prefer ephemeral ports or otherwise avoid conflicts. Report the exact scope of the test and any runtime or platform limitations.

## 5. CI and documentation

- Add the integration command to the existing Linux `worker-smoke` job with the smallest necessary change. Preserve existing quality, Chromium E2E, Worker SSR and eight internal-path exposure assertions, action SHA pins, minimum permissions, `persist-credentials: false`, job timeouts and diagnostics.
- Preserve the existing Windows Playwright workaround (`ANCHOR_DISABLE_PLATFORM_PROXY=1`) only where it is currently required. The real Worker database test and Worker smoke must not rely on this override. Do not disable platform security features to make tests pass.
- In `README.md`, add concise prerequisites and exact local generation, migration and integration-test commands. Bring the baseline release wording and Cloudflare runtime/config descriptions up to date.
- Update `docs/PROJECT_STATUS.md` to record v0.1.0 as published (including PR #6, tag and CI evidence), introduce the v0.2.0 section, and record the actual DB-001 result without claiming a merge or release.
- In ADR-005, reconcile the Proposed status with its verified merged implementation. Update ADR-004, TECH_STACK and other affected documentation only as supported by observed results, distinguishing local D1 validation from pending remote/staging and Better Auth validation. Keep ADR-004 conditional while its outstanding requirements remain unproven.
- Record the change under Unreleased in `CHANGELOG.md`. Do not modify historical release entries unnecessarily or create separate administrative tasks.

## 6. Explicitly out of scope

- Real identity/authentication schema, Better Auth, OAuth/OIDC, Google/GitHub login, user records, sessions, grants, account UI or account deletion.
- Remote Cloudflare resources, credentials, deployments, staging/production configuration or changes to the license.
- Unrelated refactors, dependency upgrades, architecture changes, or weakening security/CI checks.
- Release publication, merge, PR creation, committing or pushing before independent review.

## 7. Acceptance checks

Run from the repository root, in order (build before runtime checks):

```sh
bun install --frozen-lockfile
bun run check
bun run test
bun run build
bun run test:e2e
bun run test:worker
bun run test:db
bun audit
git diff --check
```

Use the actual documented name if the database test command differs. Also run the migration generation/no-change and explicit local application checks described above. Inspect the final Git diff and status for unintended files, exposed secrets and persisted data. If any check fails or cannot be executed locally, report the exact command, output, reason and remaining verification needed. Do not misrepresent skipped or failing tests; do not auto-fix unrelated audit findings. Distinguish local results from CI that will only run after the later PR.

The task is ready for review only when the generated migration is versionable, both migration applications are validated, Drizzle CRUD subset (insert/read/update) succeeds in workerd, persistence survives a real restart, the existing checks remain intact, and there is no reliance on remote infrastructure or credentials.

## Official references

- https://svelte.dev/docs/kit/migrating-to-sveltekit-3
- https://developers.cloudflare.com/d1/best-practices/local-development/
- https://developers.cloudflare.com/d1/cli-commands/
- https://developers.cloudflare.com/d1/reference/migrations/
- https://orm.drizzle.team/docs/sqlite/connect-cloudflare-d1
- https://orm.drizzle.team/docs/drizzle-kit-generate

## 8. Handoff for independent review

Provide a concise report in English:
- Branch and starting commit; changed paths and purpose.
- Exact ORM/Kit/Cloudflare tool versions, configuration choices and migration layout.
- Exact commands and PASS/FAIL/SKIPPED results, including evidence of the two migration runs, insert/read/update, restart and persistent read.
- Isolation/cleanup and confirmation that no credentials, remote resources or public test endpoints were used.
- Any compatibility findings, limitations, remaining risks and relevant documentation changes.
- Suggested Conventional Commit: `feat: integrate local D1 and Drizzle (ANCHOR-DB-001)`.

Stop with the implementation available for independent review, before committing, pushing, opening a PR, deploying or publishing. Do not ask for approval for routine technical choices within scope; report and pause only for a material scope change or blocker that cannot be resolved safely.
