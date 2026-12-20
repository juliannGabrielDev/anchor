# ANCHOR-SEC-004 — Revised staging perimeter (follow-up)

## Maintainer decision

Julián has decided not to register a payment method for Cloudflare Zero Trust. Do not enroll in Zero Trust, create Access applications or service tokens, request billing information, or purchase services. This instruction supersedes every Cloudflare Access-specific requirement and the prior conditional remote-change proposal in ANCHOR-SEC-004. Retain the task ID, branch chore/anchor-sec-004, baseline ae9b154888ea63442fa0f0a220fd5b41ad01624e, remaining approved v0.3.0 decisions, and existing review workflow. Preserve useful local changes (release status reconciliation, preview_urls: false, docs). Inspect the current working tree before editing.

## Revised objective

Implement a lightweight, staging-only admission gate at the actual Cloudflare Worker fetch entrypoint, before any SvelteKit request handling or static asset response. This is a private test perimeter for a single maintainer and an authorized local confidential OIDC test client; it is not Anchor's identity provider, a production authentication system, or a substitute for later Better Auth/OIDC authorization. Use built-in Worker APIs; avoid new dependencies and infrastructure.

### Browser and backchannel

- Interactive browser: HTTPS HTTP Basic authentication with a fixed synthetic username and a dedicated, randomly generated high-entropy staging password (at least 256 random bits, encoded in a safe printable format). Use a standard 401 WWW-Authenticate Basic challenge, with a staging-specific realm. No custom login form, cookies, D1 users, or permanent account sessions for this perimeter. Explain that browsers may cache Basic credentials and logout behavior is browser-dependent; rotate the password to revoke it. Test browser navigation across an unrelated origin and return to staging; the real Google callback remains AUTH-001 evidence.
- Server-to-server: use a distinct randomly generated 256-bit staging service credential supplied only in a dedicated header (e.g. X-Anchor-Staging-Token). It must not share the browser password. The future confidential test client must keep this credential server-side. Do not use Authorization for this perimeter's backchannel credential: OAuth client authentication may need its own Authorization Basic header. On service-authenticated requests, preserve the OAuth Authorization header unchanged, and remove the staging service header before passing the request to downstream code. When authenticating the browser through Basic, strip ONLY the validated perimeter Basic Authorization header before dispatch. If the service header is present but invalid, reject rather than falling back to browser auth. Malformed, duplicated or oversized credentials must be rejected safely; do not disclose which secret is wrong.
- Use Cloudflare Worker Secret bindings, e.g. ANCHOR_STAGING_BASIC_PASSWORD and ANCHOR_STAGING_SERVICE_TOKEN. Never embed real values at build time, in source, in browser bundles, URLs, examples, logs, CI, screenshots or reports. Generate credentials locally using a cryptographically secure random source and provision via supported Worker secret commands or dashboard after review. Do not request secrets through chat; do not transfer them to Google or third-party origins. Use constant-time comparison of fixed-length digests (or supported constant-time equivalent); do not compare secret strings directly.
- No public bypass paths. Both credentials only admit requests to staging; later Anchor sessions, OAuth client authentication, consent and authorization remain independent. Avoid cache leakage: unauthorized responses must not be cacheable, and protected responses must not be served by shared caches before authentication; use Cache-Control: private, no-store for staging as appropriate, including assets. Do not log auth headers. Keep production disabled.

### Gate placement and deployment

- Inspect the actual SvelteKit 3 Cloudflare adapter output, asset handling and generated entrypoint. Implement a staging-specific Worker fetch wrapper or equivalent supported entrypoint integration, without editing generated files by hand. Delegate authorized SSR, static assets and existing bindings correctly and sanitize gate credentials before delegation. Do not rely on hooks.server.ts alone: Cloudflare can serve static assets without executing application middleware.
- In staging deployment configuration set assets.run_worker_first: true and preview_urls: false explicitly. Preserve safe development/test behavior. Ensure the wrapper always enforces the gate if selected, regardless of missing secrets, headers or runtime environment markers. A staging deployment must not accidentally use the original unprotected entrypoint; verify the final generated Wrangler config and wrapper before invoking deploy. Confirm exact pinned Wrangler schema and adapter support; test an actual built artifact with isolated workerd and synthetic runtime secrets. If the generated router handles assets separately, use a guarded ASSETS.fetch fallback for asset requests after authentication while preserving existing SSR routing behavior. Verify behavior empirically.
- If either required secret is missing or invalidly configured, deny all staging requests with a generic non-cacheable response. Never degrade to public access. Keep existing explicit ANCHOR_ENV=staging, account/Worker/D1 target checks, no credentialed CI, and no production resources. Do not add a configurable bypass to the staging deployment.
- Read-only inventory of exact staging Worker, hostnames, routes, custom domains, Version URLs, and separate Preview deployments. Disable or protect alternative URLs, including old versions without this gate. The setting preview_urls: false disables Version URLs; do not assume it covers separate Previews. Do not change the shared workers.dev subdomain or other projects.
- Define a safe deployment sequence: if possible disable public exposure first, ensure alternate URLs are unavailable, deploy the guarded Worker with both secret bindings present, then enable only the target workers.dev endpoint and immediately test. If provisioning requires a secret version/deploy action, scope and order it so no unguarded older release is exposed. If authorization cannot be verified or deployment fails, disable every reachable staging hostname and suspend deployments until protection is restored. Revoking a credential alone is not a remedy for anonymous exposure. Avoid rolling back to an unguarded artifact. Document that workers_dev: true on future deploys may re-enable the route; reverify gate and configuration before re-enabling exposure.

## Documentation

Revise ADR-006 and the affected README, SECURITY, THREAT_MODEL, ADR-003, PROJECT_STATUS, TECH_STACK, CHANGELOG. State that Cloudflare Access was considered and rejected for this release because onboarding requires payment details even on Free. Record the chosen perimeter, risks (replayable secrets, manual rotation, browser Basic credential caching, no per-user audit, requests to staging consume Worker quota), and the cost implications of running the Worker before static assets. Do not claim that this is production-grade identity or the same as an individual identity allowlist. State that the maintainer alone holds the browser secret; the local confidential test client holds the separate service secret. ADR-006 remains Proposed until verified, ADR-004 Conditional. No changes to roadmap or other approved identity decisions.

Official references:
- https://developers.cloudflare.com/cloudflare-one/setup/
- https://developers.cloudflare.com/workers/static-assets/binding/
- https://developers.cloudflare.com/workers/runtime-apis/web-crypto/
- https://developers.cloudflare.com/workers/versions-and-deployments/version-urls/
- https://developers.cloudflare.com/workers/previews/

## Validation

Add unit tests and actual built-worker integration tests for the following, using synthetic secrets and isolated local resources. Run the original task's quality, unit, build, E2E, Worker smoke, D1 and diff checks.

- Development/test behavior unchanged; production remains disabled.
- Staging with missing/invalid configuration rejects browser and service requests, including a real emitted JS/CSS asset and HEAD requests.
- Anonymous, wrong/malformed Basic credentials, missing or invalid service credentials rejected on root, deep links, reserved future OAuth/OIDC paths and real existing assets. Test no bypass via alternative paths, unusual methods, query parameters or spoofed headers.
- Correct browser credentials reach application SSR EN/ES and actual emitted assets; existing internal paths still return 404. Repeat anonymous request after an authorized request to demonstrate no cached private content.
- Correct service credential reaches the app; verify separately that OAuth Authorization would survive unchanged and the staging credential is removed before delegation. Wrong service token cannot fall back to valid Basic.
- Verify wrapper entrypoint and assets.run_worker_first: true and preview_urls: false in actual staging deployment configuration, omitted or appropriate in local/migration configs. Test that missing staging gate or config mismatch stops deployment.
- Test representative browser cross-origin return navigation without real Google credentials, and document remaining callback/PKCE interop risks.
- After independent review and explicit authorization of revised remote scope, run the equivalent matrix against the actual staging hostname and all discovered alternative entry points. Distinguish real endpoint functionality from perimeter-only tests. Use sanitized results; no secret strings in commands/reports or output. Confirm behavior after authorized deployment.

## Review workflow

Complete local implementation and docs, then return review package before any remote mutation, commit, push or PR. Include actual changed paths, configuration guard, test matrix, exact proposed remote secret provisioning/deployment/route changes, rollback sequence, cost expectations, limitations and GO/NO-GO. The previous remote authorization proposal concerned Cloudflare Access, not the revised design. No remote action until Julián approves the new exact scope. No Google setup, Better Auth, OIDC endpoints, D1 migrations, new domain, paid services or production changes in this task.

Once approved and remotely verified, update documentation with factual evidence and return for final review. ANCHOR-AUTH-001 remains blocked until the staging perimeter is demonstrated.

