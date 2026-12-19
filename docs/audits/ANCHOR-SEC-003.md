# ANCHOR-SEC-003 — v0.2.0 Core Infrastructure Release Audit

- **Date**: 2026-12-19
- **Audited commit range**: `v0.1.0` (`8e4a0b84578e71673b5e88ab6d9645034c9bfef6`) .. `72d07c0e4fe47f80093a2642e5474a7ee420a471` (`main`, PR #8 merge)
- **Audit branch**: `chore/anchor-sec-003`
- **Repository**: https://github.com/juliannGabrielDev/anchor
- **Scope**: Local D1 + Drizzle ORM integration (`ANCHOR-DB-001`, PR #7), environment isolation and staging validation (`ANCHOR-DB-002`, PR #8), CI workflow updates, repository hygiene, dependency audit, and `v0.2.0` prerelease readiness. Authentication, OIDC, production identity schema, and production resources are out of scope.
- **License status**: **Pending maintainer decision.** Anchor does not currently have a `LICENSE` file and is not open-source licensed.

## Release-readiness recommendation

**GO for the `v0.2.0` Core Infrastructure prerelease only (pending independent review and closing PR CI).**

No release-blocking security, isolation, or secret-exposure findings were identified. One moderate dev-only transitive advisory (`GHSA-67mh-4wv8-2f99`, `esbuild@0.18.20` via `drizzle-kit`) is documented below as a non-blocking development tooling risk.

## 1. Milestone acceptance checklist

| Criterion | Status | Evidence |
| --- | --- | --- |
| Local D1 binding + typed server-only Drizzle client (`cloudflare:workers`) | PASS | `apps/anchor/src/lib/server/db/index.ts`, `schema.ts`, `src/app.d.ts`, `cloudflare.config.ts`; merged in PR #7 (`a910464`, CI [`50544549251`](https://github.com/juliannGabrielDev/anchor/actions/runs/50544549251)) |
| Versioned SQL migrations + idempotent apply + no-change generate | PASS | `apps/anchor/drizzle/0000_redundant_titanium_man.sql` and `meta/`; `bun run db:generate` reports `No schema changes, nothing to migrate` |
| Real `workerd` insert/read/update, restart, persistence, and cleanup | PASS | `bun run test:db` passed 8/8 checks in isolated temp state; `stopWorkerAndConfirmExit` verified by 3 unit tests |
| Credential-free local dev/build/preview/CI; isolated test state | PASS | `ANCHOR_ENV` defaults to `development`; `vite.config.ts` sets `persistState: false` when `ANCHOR_ENV=test`; CI has no cloud credentials |
| Explicit staging selection, read-only remote check, production blocked | PASS | `db-env.mjs`, `staging.mjs`, and 11 unit tests in `apps/anchor/src/db-env.test.ts` (PR #8, `72d07c0`, CI [`50554123824`](https://github.com/juliannGabrielDev/anchor/actions/runs/50554123824)) |
| Staging migration, two deploys, remote persistence, and cleanup | PASS (prior DB-002 evidence) | See Section 4 below; retained `anchor-staging` and `anchor-staging-db` for `v0.3.0` |

## 2. Focused security & repository hygiene audit

- **Environment guards (`db-env.mjs`, `staging.mjs`)**: Unset/empty `ANCHOR_ENV` defaults to `development` (ignoring Vite's `NODE_ENV=production`). `production` and unknown values throw. Staging commands require explicit `ANCHOR_ENV=staging`, 32-char hex `CLOUDFLARE_ACCOUNT_ID`, and non-synthetic UUID `ANCHOR_STAGING_D1_DATABASE_ID`, and perform a read-only `wrangler d1 list --json` check confirming account, database name (`anchor-staging-db`), and UUID before migrating or deploying. Arbitrary pass-through flags are rejected.
- **Data & exposure**: Only the synthetic `infrastructure_probe` table exists. No public DB probe routes were added. `apps/anchor/tests/db/probe-worker.ts` stays outside `src/routes` and production builds. `bun run test:worker` confirmed HTTP `200` on `/?lang=en` and `/?lang=es` and HTTP `404` with no leaked markers on all 8 internal paths.
- **Repository hygiene**: `67` tracked files inspected (`git ls-files`). Sensitive-path scan returned only `.env.example` (placeholders only) and `apps/anchor/wrangler.jsonc` (CLI-only local config with synthetic UUID). Pattern scan for account IDs, real staging D1 UUID, account-specific `workers.dev` URL, and email returned **0 matches**.
- **CI supply-chain invariants (`.github/workflows/ci.yml`)**: `permissions: contents: read`, `persist-credentials: false`, bounded job timeouts, frozen lockfile installs, credential-free execution, and immutable full commit SHA pins for all four external Actions remain intact.

## 3. Dependency audit (`bun audit`)

- **Tool**: `bun audit` (Bun `1.4.4`), **exit code**: `1`
- **Summary**: `1` moderate finding (`0` critical, `0` high, `1` moderate, `0` low).

| Advisory | Severity | Package (version) | Path | Scope & reachability | Disposition |
| --- | --- | --- | --- | --- | --- |
| `GHSA-67mh-4wv8-2f99` | Moderate | `esbuild@0.18.20` (`<=0.24.2`) | `workspace:@anchor/web > drizzle-kit > esbuild` | Dev-only CLI transitive dependency; enables cross-origin requests against `esbuild`'s dev server. Not bundled into the Cloudflare Worker runtime and not used to serve HTTP traffic. | **Non-blocking** for `v0.2.0`; track for remediation when upgrading `drizzle-kit` |

## 4. Prior remote staging evidence (from `ANCHOR-DB-002`, not re-run in this audit)

The following sanitized results were observed during `ANCHOR-DB-002` (PR #8):
- Dedicated `anchor-staging-db` created; `0000_redundant_titanium_man.sql` applied once; second application returned `No migrations to apply!`.
- Remote schema confirmed `infrastructure_probe` and one `d1_migrations` entry.
- `anchor-staging` deployed twice to a provisional `workers.dev` staging URL with distinct Version IDs (prefixes `647d45bf` and `591f5614`) and unchanged `env.DB (anchor-staging-db)` binding.
- Bilingual HTTPS SSR returned HTTP `200` and all 8 internal routes returned HTTP `404`.
- A synthetic probe row inserted/read/updated via authenticated administrative D1 queries persisted across the second deployment and was then deleted (`remaining: 0`).
- **Scope caveat**: Administrative remote D1 queries do **not** by themselves prove Drizzle CRUD inside the deployed Worker, Better Auth/OIDC compatibility, or production readiness.

## 5. Release candidate local validation (this audit)

| Command | Result | Details |
| --- | --- | --- |
| `bun install --frozen-lockfile` | PASS | 188 installs across 357 packages (no changes) |
| `bun run check` | PASS | Biome: 27 files clean; `svelte-check`: 0 errors, 0 warnings |
| `bun run test` | PASS | 4 test files, **28/28 tests** (`db-env` 11, `locale` 9, `worker-smoke` 5, `db-integration` 3) |
| `bun run build` | PASS | `@sveltejs/adapter-cloudflare` built cleanly with safe default `development` |
| `bun run db:generate` | PASS | `No schema changes, nothing to migrate` |
| `bun run test:worker` | PASS | SSR `en`/`es` HTTP `200` + 8 internal paths HTTP `404` |
| `bun run test:db` | PASS | 8/8 checks in isolated `workerd` state |
| `bun run test:e2e` | SKIPPED/BLOCKED locally | Port `4173` falls inside Windows excluded TCP range `4094–4193` on this host; passed in Linux `main` CI [`50554123824`](https://github.com/juliannGabrielDev/anchor/actions/runs/50554123824) |
| `bun audit` | 1 moderate | `GHSA-67mh-4wv8-2f99` (`esbuild@0.18.20` via `drizzle-kit`, dev-only) |
| `git diff --check` | PASS | No whitespace or conflict markers |

## 6. Rollback & recovery policy

- **Worker code rollback**: Revert the squash-merge commit on a new branch (`git revert <merge-sha>`), open a PR through CI, and redeploy the previous compatible Worker build. Rolling back Worker code does **not** roll back D1 schema or data.
- **D1 schema/data recovery**: For future production, destructive migrations require separate maintainer approval, a pre-migration restore point/backup plan, verified restoration steps, and coordinated application compatibility checks before execution. No remote rollback or deletion was performed during this audit.

## 7. Known limitations & `v0.3.0` prerequisites

- **No authentication or production readiness**: Better Auth, OAuth/OIDC, Google sign-in with PKCE, real identity schema, and production resources remain planned for `v0.3.0+`.
- **Staging restriction required**: Restrict access to the provisional staging `workers.dev` URL before introducing real authentication in `v0.3.0`.
- **`ADR-004` stays `Conditional`**: Pending deployed-Worker Drizzle/identity integration and Better Auth/OIDC proof on staging.
- **License pending**: Anchor still has no `LICENSE` file.
- **Package version alignment**: `apps/anchor/package.json` version updated from `0.1.0` to `0.2.0` to match the release tag; no dependency versions changed.
