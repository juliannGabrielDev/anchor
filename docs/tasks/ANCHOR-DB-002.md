# ANCHOR-DB-002 — Database Environment Isolation

## Objective

Complete the database infrastructure milestone of Anchor v0.2.0 by establishing isolated development, testing, staging and future production environments, then validating the existing D1 migration and persistence workflow against a real, dedicated Cloudflare staging deployment.

Preserve the local-first workflow from DB-001 and keep production unavailable until a later authorized task. Authentication, identity schema and OIDC remain out of scope.

## 1. Verified baseline and workflow

- Repository: https://github.com/juliannGabrielDev/anchor
- Latest verified main: `a910464d9809d990a02739314e3a7c5fbb94d9b5` (merged PR #7, ANCHOR-DB-001): https://github.com/juliannGabrielDev/anchor/pull/7
- Main CI: https://github.com/juliannGabrielDev/anchor/actions/runs/50544549251 — Quality, Chromium E2E, Worker Smoke and local D1 integration passed.
- Branch: `feat/anchor-db-002`, based on clean, updated main. If main has moved, inspect the changes and preserve unrelated work; do not force-reset.
- Current tooling: Bun 1.4.4, SvelteKit 3.5.3, adapter-cloudflare 10.0.1, Wrangler 4.176.0, Drizzle ORM 0.45.4 and Drizzle Kit 0.31.11. Retain exact dependency pins and root bun.lock unless a necessary compatibility change is demonstrated.
- Read AGENTS.md, docs/PROJECT_STATUS.md, PROJECT_CONTEXT.md, ARCHITECTURE.md, TECH_STACK.md, ROADMAP.md, DEVELOPMENT_STANDARDS.md, DATA_MODEL.md, SECURITY.md, THREAT_MODEL.md, ADR-003/004/005 and the existing application configs, database module, migrations, tests, manifests and CI workflow before editing.

DB-001 established an isolated local synthetic infrastructure_probe table, explicit repeatable local migrations and real workerd insert/read/update/restart persistence tests. Do not reimplement those features or revisit the completed review.

## 2. Approved architectural decisions

The maintainer approved all six decisions:

1. Provision and validate staging in v0.2.0; defer actual production resources.
2. Use one Cloudflare account with distinct Workers and D1 databases per remote environment.
3. Apply migrations manually and explicitly in each environment; no automated remote migrations or deployments from GitHub Actions in this task.
4. Review destructive migrations separately and require a recovery procedure before applying them in future production.
5. Development is the safe default; staging and future production must be selected explicitly.
6. Initially use a provisional workers.dev staging URL for the existing non-sensitive application shell. Do not expose diagnostic endpoints or real identity data. Restrict staging access before introducing real authentication in v0.3.0.

Target resource layout:

| Environment | Worker | D1 state |
| --- | --- | --- |
| Development | Existing local Worker | Existing local DB, synthetic ID |
| Test | Isolated temporary Worker fixture | Fresh test-owned local DB per run |
| Staging | anchor-staging | anchor-staging-db (distinct real D1 UUID) |
| Production | anchor-production (reserved only) | anchor-production-db (reserved only; not provisioned) |

All environments use the same DB binding name, server-only Drizzle module, schema and versioned migration directory. Never copy real user data into development or staging. Separate credentials, secrets, state and resource identifiers.

## 3. Environment selection and configuration

- Preserve the SvelteKit 3 / adapter-cloudflare architecture: application runtime config in apps/anchor/cloudflare.config.ts, explicit Wrangler CLI-only configuration for migrations, and database access through cloudflare:workers. Do not reintroduce a legacy Worker entrypoint or event.platform.env.
- Verify the supported configuration and deployment mechanisms for the installed adapter/Cloudflare tooling. Use official documentation and installed CLI help/types. Keep compatible tools pinned. If the newer Cloudflare CLI is required, justify it, pin its compatible stable version, and avoid a broad tooling migration.
- Define explicit development, test and staging targets, and reserve production as unavailable. Ensure a plain local dev, build, preview and CI run cannot target remote data or implicitly provision anything. In particular, Vite's default build mode named production must not be interpreted as authorization to target the live production environment.
- Keep the current local synthetic database ID and developer state path functional. Maintain the separate test persistence directory and isolated fixture. No remote binding from normal local dev or tests.
- Require explicit staging resource identity, validated configuration and environment selection before any remote operation. Fail closed when the environment is unsupported, staging configuration is missing/invalid, the target is local/synthetic, or a production target is requested.
- Store real account-specific values in ignored local configuration/environment variables or Cloudflare-managed settings. Commit placeholder examples and document what to configure, not real account-specific configuration, credentials, tokens, local state or private handoffs. Do not print sensitive values in logs or errors.
- Maintain alignment between runtime and migration targets. Use a shared validated environment mapping or another small, testable mechanism to prevent mismatched database identities between the application and its migration CLI. Do not duplicate real IDs across tracked configs.
- Keep production disabled in executable tooling; reserving its names is not permission to create resources, supply actual production IDs or enable live commands.

## 4. Migration and deployment workflow

- Retain the existing Drizzle schema, generated SQL and metadata under apps/anchor/drizzle. Do not generate another migration simply to add an environment.
- Preserve root commands bun run db:generate, bun run db:migrate:local and bun run test:db.
- Add explicit, documented staging commands or an equivalent small validated workflow (recommended names: db:migrate:staging, deploy:staging). Use only lockfile-resolved compatible tooling. No generic unvalidated argument pass-through that can redirect an approved staging command to another database or silently switch between local and remote.
- The local migration command must explicitly target local state; the staging migration command must explicitly target the verified staging D1 database and the correct remote operation. Verify actual selected resource, migration discovery and expected environment before mutation. Production migrations/deploys must remain blocked; document the intended future procedure rather than implement a usable production command.
- Use a manual, reviewable migration workflow: generate SQL from schema; review the diff; apply and verify locally; apply the same migration to staging; verify migration state and data; deploy compatible application code. Never use drizzle-kit push as a substitute for migrations or migrate automatically during application startup.
- Document how future destructive migrations will require explicit maintainer approval and a recovery plan (including how to identify the pre-migration restore point or backup, verify restored state, and coordinate application compatibility). Distinguish rollback of Worker code from rollback of database schema/data. Do not perform destructive recovery drills or restore shared databases in this task.
- No new automated deploy job, credential-bearing CI job or cloud credential in GitHub Actions. Keep CI local and repeatable.

## 5. Local verification before independent review

Implement testable fail-closed target validation without involving the Cloudflare account. Cover at least:

- Default development and test selection use local data only.
- Normal build/preview and existing CI succeed without cloud credentials or remote configuration.
- Explicit staging selection requires a valid staging database identity and cannot accept a synthetic local ID, an unsupported environment, a mismatched migration target or a production target.
- Missing/invalid staging configuration and production requests fail before spawning a remote command or provisioning anything.
- Existing DB-001 migration, CRUD subset, restart persistence and cleanup tests still succeed.
- No credentials, database state, test fixture outputs or environment-specific secrets enter Git.

Use unit tests and safe configuration checks or dry-runs where supported; do not fake remote success. Check that the selected deployment mechanism works with the actual SvelteKit 3 output and does not accidentally create resources during a normal build.

Respect AGENTS.md: stop once for independent review before remote provisioning/deployment, committing or pushing. Present the local implementation, validation results and exact planned staging operations. The maintainer has approved the staging scope, but the review must precede executing those operations. Do not create a separate PR just for this checkpoint.

## 6. Staging validation after review approval

Once the independent review has approved the implementation and the maintainer authorizes the staging operations, perform only the staging operations below. If authentication is necessary, use an existing authorized Cloudflare session or ask the maintainer to authenticate securely outside the conversation. Never ask them to paste access tokens or credentials. If account access, quota, compatibility or authorization is unavailable, report the blocker and do not claim staging validation.

1. Verify the intended Cloudflare account, the staging names and available quota. Use existing resources only if positively identified as Anchor staging and safe for synthetic testing; otherwise provision exactly one dedicated staging D1 database and the staging Worker. No production resources, billing-plan changes, paid add-ons, custom domains or unrelated account modifications.
2. Configure the staging DB binding and migration command using the actual staging database ID through the approved local configuration mechanism. Verify they refer to the same resource.
3. Apply the existing versioned migration to staging explicitly and verify the expected infrastructure_probe schema and migration tracking entry. Reapply the same migration and verify no additional migration is applied. Do not reset existing staging data or rely on a command that discovers zero migration files.
4. Build and deploy the current Anchor shell to the staging Worker through the verified adapter-compatible deployment workflow. Verify the deployed target, D1 binding and a successful HTTPS SSR response from the provisional workers.dev URL. Preserve EN/ES behavior and existing internal file exposure protections; no diagnostic or database mutation endpoint may be added to the public app.
5. Use an authenticated administrative D1 operation to insert a uniquely identified synthetic probe value in the verified staging database. Read it back and verify the exact value. Update it and verify the new value. Do not use personal or real identity data.
6. Redeploy the same compatible application to the same staging Worker and database without reseeding, migrating again or recreating the database. Verify a distinct deployment/version event through supported Cloudflare tooling, the unchanged staging binding, working HTTPS SSR and the exact updated probe value after deployment. If a new deployment cannot be demonstrated, say so rather than call a no-op a redeployment.
7. Delete only the uniquely identified probe row created by this validation (if no longer needed), and verify that row cleanup. Keep the staging Worker, database and applied migration for the next version. Do not delete shared resources or state.
8. Record the staging URL, safe deployment evidence, explicit migration results, synthetic persistence checks, observed costs/quota information where available, and limitations. Keep credentials and account-specific IDs out of public logs and repository documentation.

Scope of evidence: administrative remote D1 queries plus staging deployment verification establish remote migration and D1 data persistence across Worker deployments. They do not by themselves establish Drizzle CRUD inside the deployed Worker or Better Auth/OIDC compatibility. If a non-public, access-controlled test of the actual deployed Worker binding can be performed safely with existing supported tooling, report it separately; do not add a public probe endpoint, a permanent test Worker or real authentication merely to obtain that evidence. Preserve the existing real local Drizzle runtime proof.

## 7. Documentation and status

- Update README.md with environment matrix, configuration placeholders, exact commands, safe default behavior, manual staging deployment/migration steps, and prerequisites. Explain explicitly that production is not provisioned and cannot be targeted.
- Reconcile the completed DB-001 references in PROJECT_STATUS.md, TECH_STACK.md and ADR-004 using PR #7, commit and main CI evidence. Do not create a separate documentation task.
- Expand ADR-003 to describe the approved isolation, one-account resource separation, explicit remote selection, local CI and manual migration policy. Keep production as a future target. Update ADR-004 with observed staging validation progress only; keep it conditional until the remaining Better Auth/OIDC requirements are proven.
- Update relevant SECURITY.md / THREAT_MODEL.md sections only where the environment boundary adds a new risk or control. Record the requirement to restrict staging before real authentication and protect secrets. Add an Unreleased entry in CHANGELOG.md.
- Record actual task status and test evidence in PROJECT_STATUS.md. Do not mark DB-002 merged or v0.2.0 released before that occurs. No unrelated documentation cleanup.

## 8. Acceptance checks

Run from the repository root before review, and rerun affected checks after any corrections:

```sh
bun install --frozen-lockfile
bun run check
bun run test
bun run build
bun run test:e2e
bun run test:worker
bun run test:db
git diff --check
```

Run any new environment guard/configuration tests and verify the default CI path needs no cloud credentials. Run bun audit if the dependency graph changes (report existing/new findings without unrelated automatic fixes). Inspect git status and final diff for accidental secrets, resource IDs, local state and out-of-scope changes.

For final DB-002 acceptance, record successful staging migration + repeat/no-op, two deployment events and persisted synthetic data, working staging application, environment isolation/guards, and local regression checks. If staging validation cannot be completed, report the actual blocker and keep remote validation pending. Do not weaken CI or claim proof of real identity behavior. The later PR must pass existing GitHub Actions before squash merge.

## 9. Exclusions and handoff

Out of scope: production resources, production deploys/migrations, real identity schema and user data, Better Auth/OIDC, OAuth provider registration, custom domains, paid services, auto-deploy workflows, license changes, unrelated refactors, tagging or publishing v0.2.0.

Provide a concise English implementation report:
- Branch and starting commit; changes and reasoning.
- Exact configuration, dependency/tooling versions, environment selection and documented commands.
- Local validation and fail-closed evidence, including negative cases.
- Planned remote steps and account access prerequisites at the review checkpoint.
- After approval: staging operations and sanitized proof, exact test results, remaining limitations and any costs/quota observations.
- Suggested Conventional Commit: `feat: isolate database environments and validate staging (ANCHOR-DB-002)`.

Stop for the independent review described above before the first remote mutation/deploy, commit or push. After the single review and authorized staging validation, report evidence for the normal PR/CI flow; do not merge or publish. Routine implementation choices within approved scope do not need additional approval.

## Official references

- https://developers.cloudflare.com/d1/configuration/environments/
- https://developers.cloudflare.com/d1/best-practices/local-development/
- https://developers.cloudflare.com/d1/reference/migrations/
- https://developers.cloudflare.com/d1/cli-commands/
- https://developers.cloudflare.com/workers/wrangler/commands/d1/
- https://developers.cloudflare.com/cf/projects/
- https://svelte.dev/docs/kit/migrating-to-sveltekit-3
- https://orm.drizzle.team/docs/sqlite/connect-cloudflare-d1
