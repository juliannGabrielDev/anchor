# ANCHOR-SEC-004 — Staging Access Protection

## Objective

Protect the existing Anchor staging Worker before any real identity data or authentication endpoints are introduced. Establish and verify a Cloudflare Access policy that supports both authorized browser navigation and authenticated server-to-server requests, without exposing alternative staging URLs. Record the decision in ADR-006 and reconcile the release baseline documentation.

This is the first task of v0.3.0 — Identity Infrastructure. It is a security/infrastructure task, not an implementation of Better Auth or OIDC.

## Baseline and workflow

- Repository: https://github.com/juliannGabrielDev/anchor
- Verified baseline: main and tag v0.2.0 at ae9b154888ea63442fa0f0a220fd5b41ad01624e; closing PR #9; CI run 50555981442 passed Quality, Chromium E2E, and Worker Smoke.
- Branch: chore/anchor-sec-004 (branch from current main after verifying baseline and worktree).
- Read AGENTS.md and the relevant architecture, roadmap, security, threat model, development standards, prompt conventions, project status, ADR-003/004/005, and SEC-003 audit. Follow repository conventions.
- Existing staging resources: anchor-staging Worker and anchor-staging-db D1, already provisioned and validated. Keep the provisional workers.dev hostname. Do not rename the shared account subdomain. Keep development/test local and isolated, production disabled.
- The repository is public. Never disclose account identifiers, environment-specific URLs, credentials, emails, raw authentication responses, D1 UUIDs, cookies, tokens, or private configuration in Git, reports, logs or test artifacts.
- Final review must occur before commit/push. Remote configuration changes require independent review of the exact proposed changes and explicit authorization from Julián before execution. Approval of the architecture establishes the intended design, not permission to mutate the account. Continue local work and read-only inventory while preparing that review.

## Approved architectural direction (v0.3.0)

These decisions are approved for planning. Implement only the staging protection portions in this task.

- Only Julián may access staging interactively. Use a precise allowlist for his authorized identity and Cloudflare Access for the entire staging surface.
- Retain workers.dev provisionally. Protect browser routes, including future Google callback and OIDC authorization, with Access. Use a dedicated service credential for the future confidential test client's backchannel requests (token, discovery, JWKS). No public exceptions by default; disable or protect previews and version URLs.
- Better Auth and its OAuth Provider remain conditional on staging proof using the existing SvelteKit 3, D1 and Drizzle stack. Pin all direct dependency versions exactly. Only Google in this release; no custom passwords.
- Internal user ID independent of email/provider ID. Store minimum identity: name, email, verified status, image, provider identity and necessary technical metadata. Future account linking must be explicit from an authenticated session. Avoid retaining Google tokens unless strictly necessary; investigate library behavior and secure alternatives.
- Central session target: seven days with renewal by activity, absolute maximum 30 days. OIDC access token target: 15 minutes, no refresh tokens during the proof. Evaluate enforcement with the selected implementation; do not silently weaken these choices.
- Authorization Code + PKCE S256, scopes openid/profile/email, manual restricted client registration, exact redirect URIs. No dynamic public registration. An independent server-backed test client runs locally in apps/oidc-test-client in a later task.
- Use an authorized test account and remove its identity test data at the end of validation. If Better Auth cannot satisfy requirements, document incompatibility and evaluate alternatives before adoption.
- Subsequent tasks: ANCHOR-AUTH-001 (Identity Foundation: real Worker D1/Drizzle CRUD, Better Auth and Google); ANCHOR-AUTH-002 (OIDC Provider Validation); ANCHOR-SEC-005 (closing audit). ADR-007 and ADR-008 belong to the AUTH tasks. ADR-004 stays Conditional until evidence supports acceptance.

## Scope

### 1. Inspect and design

Inspect the current deployed staging configuration read-only using authorized tooling, along with cloudflare.config.ts, Wrangler configuration, scripts and tests. Confirm target Worker, existing Access applications and policies, all routable hostnames (workers.dev, preview/version URLs, custom domains/routes if any), and current plan capabilities. Do not modify other Workers, shared identity providers, account-wide settings, or existing unrelated Access applications. Avoid changing the D1 database.

Use current official Cloudflare documentation and record the chosen mechanism and its constraints:
- https://developers.cloudflare.com/workers/configuration/routing/workers-dev/
- https://developers.cloudflare.com/workers/configuration/cloudflare-access/
- https://developers.cloudflare.com/cloudflare-one/access-controls/service-credentials/service-tokens/

Prefer the per-Worker Access integration for the existing workers.dev URL. Confirm how the browser Allow policy and Service Auth policy coexist, including policy evaluation, expected audience, supported identity mechanism, and service credential lifecycle. Scope the service credential to this staging application and its required request surface using supported controls. If path restrictions are feasible, validate the exact boundaries without creating unprotected paths. If only whole-Worker service authorization is supported, document that trust boundary and the requirement for application-level authorization in AUTH tasks. Access proves admission to staging; it does not grant Anchor sessions, OAuth clients, scopes, or user permissions.

Design for a browser-based Google OAuth return using the existing Access session, with the future callback URL matching the registered redirect URI exactly. Do not assume Google accepts workers.dev or that an actual OAuth flow is already verified. For the local confidential OIDC test client, use dedicated Access headers on backchannel requests, independently of OAuth client authentication and PKCE. Never expose service credentials to browser code, redirect URLs or Google. Confirm how discovery/JWKS clients can supply Access headers; record interoperability constraints and defer real OIDC validation to AUTH-002. Do not add public bypasses to work around incompatibility.

Prepare a compact remote change proposal with the precise target, policy type and scope, authorized interactive identity (communicate privately), preview approach, service token storage/expiry/revocation, read-only preflight, verification matrix, expected cost/plan impact and rollback. Rollback must preserve protection or disable exposure if the protection cannot be restored safely. Do not request secrets via chat or commit them. If access or capabilities are unavailable, document the exact blocker and continue safe local work.

### 2. Local repository work before remote execution

- Add docs/adr/006.md (ADR-006 | Staging Access and Exposure Policy). Describe boundaries, policy intent, alternative routes, service credential separation, expected OAuth/OIDC behavior, failure cases, cost assumptions and validation status. Do not state remote verification before it happens.
- Update security/threat model and relevant infrastructure docs. Document local-only credential handling, precise target checks, emergency revocation, and safe staging deployment practices. Keep examples synthetic. Avoid introducing unnecessary dependencies or production resources.
- If configuration changes are needed to disable previews or avoid exposure, use the supported SvelteKit/Cloudflare runtime configuration and existing environment guards. Ensure staging deployments never silently remove Access or re-enable unprotected URLs; demonstrate the behavior with appropriate checks. Do not enable new public routes, probes or debug endpoints for testing.
- Reconcile README, PROJECT_STATUS, TECH_STACK, CHANGELOG and other affected status references: v0.2.0 was published, PR #9 merged and CI green. Preserve the distinction between prior administrative D1 persistence proof and unverified Drizzle CRUD executed from a deployed Worker. Document current task state truthfully; keep package version 0.2.0 until release preparation.
- Retain the approved v0.3.0 decision summary in the relevant documentation as scope and planned decisions. Do not mark ADR-007/008 accepted or ADR-004 validated prematurely.

### 3. Remote execution, after explicit scoped authorization

Only apply the reviewed changes to the staging Worker and its dedicated Access resources. Create a dedicated short-lived service token if authorized, transfer/store it using a secure local secret mechanism, and never print it. Do not create Google credentials, OAuth provider clients, custom domains, production resources, paid services, or perform remote migrations. A staging deployment is only needed if a reviewed configuration change requires it; include it explicitly in the authorization scope and recheck exposure immediately afterward.

Test the actual deployed hostname and every discovered alternative entry point. Use clean unauthenticated requests, an authorized interactive browser session, and a dedicated server-side credential. Prevent automatic redirects from masking authorization results; distinguish Access challenges from application responses. Sanitize all evidence.

| Test | Expected evidence |
| --- | --- |
| Anonymous request to existing staging root and application deep links | Access denies/challenges; no application content |
| Anonymous request to paths reserved for future auth/callback/OIDC endpoints | Same perimeter enforcement regardless of path; no claim that endpoints exist |
| Authorized interactive session | Existing staging SSR succeeds for EN/ES; navigation works |
| Unauthorized identity or equivalent policy-level negative verification | Denied; explain whether real identity test or policy inspection |
| Valid service credential | Server-to-server request reaches the existing protected application; distinguish origin response from Access challenge |
| Missing and invalid service credentials | Requests cannot reach protected application |
| Preview/version/alternate hosts | Disabled or protected; no alternate route bypass |
| Authorized requests to existing internal/sensitive paths | Existing 404 protections remain effective; do not expose diagnostics |
| Redirect/return navigation | Test representative existing browser navigation under Access and identify cookie/session behavior; actual Google/OIDC callback proof remains pending |
| Persistence of perimeter after deployment | Verify after any authorized deployment; if no deployment occurs, explicitly defer post-deployment proof to next authorized staging deploy |

Do not use credentials in CI. No test should permanently weaken policies or enable a public endpoint. No sensitive header dumps, screenshots with credentials, or trace artifacts with real identities. If testing cannot prove protection, report partial/blocked status and do not introduce identity data. If rollback would reopen staging, prefer disabling public exposure.

## Exclusions

No Better Auth installation, identity schema/migrations, Google OAuth registration, OIDC endpoints, test client implementation, production changes, new public routes, GitHub login, SSO across two clients, account management, real personal data persistence, or integration with Zumbo. No broad account-wide changes, billing changes, or shared subdomain modifications. No automated remote operations in CI.

## Validation

From the repository root, run the existing applicable checks, preserving dependency locks and recording actual outcomes:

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

Run build before Worker smoke. Run bun run db:generate when schema-related verification is applicable (no schema changes expected). Reassess the previously reported moderate dev-only esbuild finding in bun audit if dependencies change or new risk is discovered; record it for the release audit. Local E2E previously encountered Windows excluded port 4173: diagnose real failures without disabling OS protections; report any unrun coverage accurately and require successful CI before merge. No remote test commands that mutate infrastructure or D1 without the scoped approval above.

## Acceptance and review report

- Remote staging is protected by a least-privilege policy for the authorized browser identity and the dedicated backchannel credential.
- Anonymous and unauthorized access cannot reach the application, including alternate URLs. Authorized browser and service requests work. Existing SSR and internal path protections remain intact.
- ADR-006 and relevant security/runbook/status documentation describe actual configuration, known limitations and rollback. No secrets, personal details or account-specific metadata are tracked.
- Local checks pass or limitations are accurately reported with follow-up evidence. No new unrelated changes to dependencies, D1, production or other projects.
- A real Google callback, deployed identity CRUD, discovery/JWKS and code/token verification remain explicit acceptance gates of AUTH-001/002, not claims of SEC-004 success.

Return a concise independent-review package: baseline/branch, changed paths, decision and policy matrix, remote change authorization status, sanitized test results (expected/actual), tools/plan costs and limitations, remaining risks, rollback procedure, and a GO/NO-GO recommendation for AUTH-001. Before remote changes, stop with the exact remote proposal ready for independent review; after authorized execution, return the complete report and stop before commit/push/PR. Do not claim completed staging protection on local evidence alone.

Suggested eventual Conventional Commit: `feat: protect staging with Cloudflare Access (ANCHOR-SEC-004)` (use docs: if only documentation changes). PR with passing CI, squash merge and branch deletion after Julián's approval.

