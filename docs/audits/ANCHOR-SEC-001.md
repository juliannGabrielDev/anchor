# ANCHOR-SEC-001 — Foundation Security and Release-Readiness Audit

- **Date**: 2026-12-18
- **Audited commit**: `6580c899609af8b58ef7630e3dc739acf13c2057` (`main`, PR #3 merge)
- **Audit branch**: `chore/anchor-sec-001`
- **Repository**: https://github.com/juliannGabrielDev/anchor
- **Scope**: `0.1.0` bilingual application shell, build output, local Wrangler Worker runtime boundary, GitHub Actions CI workflow, repository hygiene, and dependency lockfile (`bun.lock`). Authentication, OIDC, D1, and staging deployments are not implemented yet and are out of scope.
- **License status**: **Pending maintainer decision.** Anchor does not currently have a `LICENSE` file and is not open-source licensed.

## Release-readiness recommendation

**Ready for independent review (conditional go for a pre-release `0.1.0` foundation tag; dependency remediation recommended via `ANCHOR-SEC-002` before adding forms, authentication, or external exposure).**

No secrets, credentials, private notes, or internal Worker/config asset leaks were found. The `12` `bun audit` findings correspond to `11` unique GHSA identifiers; none are currently reachable in the `0.1.0` static/bilingual SSR shell.

## 1. Repository hygiene

- Tracked files inspected (`git ls-files`): `49` files.
- Sensitive-path scan (`\.env`, `\.dev\.vars`, `\.pem`, `\.key`, `\.sqlite`, `\.db`, `HANDOFF`, `wrangler`, `\.svelte-kit`, `playwright-report`, `test-results`) returned only:
  - `.env.example` (placeholder-only: `PUBLIC_APP_NAME=Anchor`, `PUBLIC_DEFAULT_LOCALE=en`)
  - `apps/anchor/wrangler.jsonc` (local-only smoke config; no `account_id`, D1 bindings, KV, routes, or secrets)
- `bun pm untrusted`: `@biomejs/biome@1.9.4` postinstall script remains blocked; Biome executes cleanly without trusting it.

## 2. Worker asset exposure verification

Executed via an isolated local Node.js script (not committed to production code) against `.svelte-kit/cloudflare/_worker.js` using local pinned Wrangler `4.176.0` / `workerd` on an ephemeral `127.0.0.1` port (`exit code 0`).

| Path | Kind | HTTP Status | Content-Type | Bytes | Internal content leaked? |
| --- | --- | --- | --- | --- | --- |
| `/?lang=en` | SSR | `200` | `text/html` | `7530` | No (normal EN SSR) |
| `/?lang=es` | SSR | `200` | `text/html` | `7575` | No (normal ES SSR) |
| `/_worker.js` | Internal | `404` | `text/html` | `1191` | No |
| `/wrangler.jsonc` | Internal | `404` | `text/html` | `1191` | No |
| `/_routes.json` | Internal | `404` | `text/html` | `1191` | No |
| `/_headers` | Internal | `404` | `text/html` | `1191` | No |
| `/_redirects` | Internal | `404` | `text/html` | `1191` | No |
| `/.assetsignore` | Internal | `404` | `text/html` | `1191` | No |
| `/package.json` | Internal | `404` | `text/html` | `1191` | No |
| `/src/app.html` | Internal | `404` | `text/html` | `1195` | No |

## 3. Dependency audit reconciliation

- **Tool**: `bun audit` / `bun audit --json` (Bun `1.4.4`)
- **Date**: 2026-12-18
- **Exit code**: `1` (non-zero due to reported advisories)
- **Scan scope**: Root `bun.lock` (`workspace:@anchor/web` direct and transitive dependencies)
- **Summary**: `12` total findings (`2` critical, `1` high, `6` moderate, `3` low) representing **`11` unique GHSA identifiers**.

**Why 12 findings vs. 11 unique GHSAs**: `GHSA-82fw-gwwq-j7x9` is reported twice by `bun audit` — once under `@vitest/mocker` (advisory ID `1193684`) and once under `vitest` (advisory ID `1193683`). All other 10 GHSA identifiers appear once.

| Advisory | Severity | Package (version) | Direct / Transitive | Prod / Dev | Reachability & uncertainty | Vulnerable range | Recommended remediation |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `GHSA-5gmw-xhrv-c9v3` | Critical | `tinypool@1.1.1` | Transitive (via `vitest`) | Dev/test | Prototype pollution gadget in worker options -> RCE. Not bundled in Worker output. Uncertainty: affects local/CI test execution if untrusted test input is passed. | `<=2.1.0` | Upgrade `vitest` / `tinypool` to patched version (`>=2.1.1` / `>=2.1.2`) in `ANCHOR-SEC-002`. |
| `GHSA-85c8-ppgw-ccpr` | Critical | `tinypool@1.1.1` | Transitive (via `vitest`) | Dev/test | Prototype pollution gadget to RCE in `run()` options. Not bundled in Worker output. Same local/CI test caveat. | `<2.1.2` | Upgrade `vitest` / `tinypool` to `>=2.1.2` in `ANCHOR-SEC-002`. |
| `GHSA-3r8g-jcqq-3p5j` | High | `@sveltejs/kit@2.70.4` | Direct | Runtime (SSR framework) | DoS while parsing form data from a remote functions `form`. **Not reachable** in `0.1.0` (no remote functions or forms exist). Reassess before adding forms/auth. | `>=2.42.0 <=3.1.0` | Track upstream SvelteKit patch (`>3.1.0` or backport) in `ANCHOR-SEC-002`. |
| `GHSA-5wg4-q3ww-283h` | Moderate | `@sveltejs/adapter-cloudflare@5.1.0` | Direct | Build/adapter | Prerendered redirect paths injecting `_redirects` rules. **Not reachable** in `0.1.0` (no prerendered redirects). | `>=4.7.0 <7.2.10` | Upgrade `@sveltejs/adapter-cloudflare` in `ANCHOR-SEC-002`. |
| `GHSA-6cf5-gc4q-fm3x` | Moderate | `@sveltejs/kit@2.70.4` | Direct | Runtime (SSR framework) | Private `query.batch` collision. **Not reachable** in `0.1.0` (no `query.batch` used). | `>=2.60.1 <=3.1.0` | Track upstream SvelteKit patch in `ANCHOR-SEC-002`. |
| `GHSA-82fw-gwwq-j7x9` | Moderate | `@vitest/mocker@3.2.7` (ID `1193684`) | Transitive | Dev/test | Path traversal / arbitrary file read via redirect mock. Not in Worker bundle. | `>=2.1.0 <4.1.11` | Upgrade `vitest` / `@vitest/mocker` to `>=4.1.11` in `ANCHOR-SEC-002`. |
| `GHSA-82fw-gwwq-j7x9` | Moderate | `vitest@3.2.7` (ID `1193683`) | Direct | Dev/test | Duplicate entry of above advisory for `vitest`. | `>=2.1.0 <4.1.11` | Upgrade `vitest` to `>=4.1.11` in `ANCHOR-SEC-002`. |
| `GHSA-qxg6-89mg-rqv8` | Moderate | `@vitest/mocker@3.2.7` | Transitive | Dev/test | Code injection via unauthenticated manual mock registration. Dev/test only. | `>=2.1.0-beta.7 <4.1.12` | Upgrade `vitest` / `@vitest/mocker` to `>=4.1.12` in `ANCHOR-SEC-002`. |
| `GHSA-67mh-4wv8-2f99` | Moderate | `esbuild@0.24.2` | Transitive (via `adapter-cloudflare`) | Dev/build | Dev server CORS request exposure (`vite dev` only; `vite@6.4.6` uses `0.25.12`, `wrangler@4.176.0` uses `0.28.2`). | `<=0.24.2` | Upgrading `@sveltejs/adapter-cloudflare` updates its `esbuild` range. |
| `GHSA-pfhg-q3qv-9q6r` | Low | `@sveltejs/kit@2.70.4` | Direct | Runtime (SSR framework) | URL redirection via enhanced form submission. **Not reachable** in `0.1.0` (no forms). | `<3.0.0` | Track SvelteKit 3.x migration in `ANCHOR-SEC-002`. |
| `GHSA-27mw-82g8-phjj` | Low | `@sveltejs/kit@2.70.4` | Direct | Runtime (SSR framework) | XSS via untrusted `cache-control` header in prerendered page. **Not reachable** in `0.1.0` (no prerendered pages). | `<3.0.0` | Track SvelteKit 3.x migration in `ANCHOR-SEC-002`. |
| `GHSA-pxg6-pf52-xh8x` | Low | `cookie@0.6.0` | Transitive (via `@sveltejs/kit`) | Runtime | Accepts cookie name/path/domain with out-of-bounds chars. Only `anchor_locale` is read and validated strictly against `['en', 'es']`. | `<0.7.0` | Resolved when `@sveltejs/kit` updates `cookie` (`>=0.7.0`). |

### Explicit review of priority advisories

- **`GHSA-3r8g-jcqq-3p5j` (`@sveltejs/kit@2.70.4`, High)**: Affects parsing form data in SvelteKit remote functions (`form`). Anchor `0.1.0` has no SvelteKit remote functions, form actions, or POST handlers. Not reachable today; **must be reassessed before implementing authentication or account forms**.
- **`GHSA-5gmw-xhrv-c9v3` (`tinypool@1.1.1`, Critical)**: Prototype pollution gadget in Vitest worker options. Dev/test-only dependency; not present in the Cloudflare Worker bundle. Mitigated by running only trusted repository tests in isolated CI runners. Upgrade via `ANCHOR-SEC-002`.
- **`GHSA-85c8-ppgw-ccpr` (`tinypool@1.1.1`, Critical)**: Prototype pollution gadget in `run()` options. Same dev/test-only scope and mitigation as `GHSA-5gmw-xhrv-c9v3`. Upgrade via `ANCHOR-SEC-002`.

## 4. CI & supply-chain controls verified

- **PR #3 CI**: https://github.com/juliannGabrielDev/anchor/actions/runs/50433375943 (`55a9f1f14769b08336936d9bf928a56506fd2242`) — `completed` / `success` (`quality`, `e2e`, `worker-smoke`).
- **`main` CI**: https://github.com/juliannGabrielDev/anchor/actions/runs/50433500645 (`6580c899609af8b58ef7630e3dc739acf13c2057`) — `completed` / `success` (`quality`, `e2e`, `worker-smoke`).
- **Artifact metadata**: `playwright-diagnostics` (ID `17287077423`, `205275` bytes, `expired: false`, expires `2026-12-26T02:44:42Z`, 7-day retention). Archive contents have **not** been manually inspected.
- **Workflow invariants**: `permissions: contents: read`, `persist-credentials: false`, bounded job timeouts, frozen lockfile installs, and immutable full commit SHA pins for all four external Actions (`actions/checkout`, `actions/setup-node`, `oven-sh/setup-bun`, `actions/upload-artifact`).

## 5. Skipped, failed, and unverified checks

- **Failed (advisory exit code)**: `bun audit` exited `1` due to the `12` findings (`11` unique GHSAs) documented above.
- **Unverified**:
  - `playwright-diagnostics` archive contents were not downloaded or manually inspected.
  - GitHub branch-protection rules on `main` were not inspected via admin API.
  - No authentication, OIDC, D1, or staging deployment exists to audit.
- **Known limitations**:
  - Playwright E2E runs on Chromium only.
  - Biome `1.9.4` excludes `**/*.svelte` (covered by `svelte-check`).
  - Local Windows Playwright keeps `ANCHOR_DISABLE_PLATFORM_PROXY=1` on `vite preview`.
  - CI emits a non-blocking `[DEP0040]` `punycode` deprecation warning inside `actions/setup-node` on Node `22.24.0`.

## 6. Foundation release rollback procedure

Because `0.1.0` has no production deployment, D1 database, or external traffic, rollback is strictly Git-based:

1. If a regression is found after merging a PR into `main`, revert the squash-merge commit on a new branch (`git revert <merge-sha>`) and open a PR through CI.
2. If a `v0.1.0` tag is created and must be withdrawn, delete the remote tag (`git push origin :refs/tags/v0.1.0`) and mark/remove any corresponding release note after maintainer approval.
3. Re-run all three CI jobs (`quality`, `e2e`, `worker-smoke`) on the reverted commit before resuming further work.
