# Project status

Target milestone `0.1.0` (unreleased). The bilingual workspace shell (`ANCHOR-INIT-001`) and Linux CI workflow (`ANCHOR-OPS-001`) are merged into `main` with passing CI on both PR #2 and `main`. No authentication, OIDC implementation, D1 schema, staging deployment, license, or release exists yet.

| Task | State | Evidence / exit condition |
| --- | --- | --- |
| ANCHOR-INIT-001 | Merged (`07eb2f0`) | PR #1 merged at `07eb2f0e6e917dc905ff616d0cc6259a4b199165` |
| ANCHOR-OPS-001 | Merged (`3bcb779`) | PR #2 (head `a133e20b8ae242901535e41e78118cdb5401c193`) merged at `3bcb77905f5f47738863c9cdae4a62fbe8918ebb`; PR CI run `50431465057` and `main` CI run `50431942924` succeeded |
| ANCHOR-DOCS-001 | Merged (`6580c89`) | PR #3 (head `55a9f1f14769b08336936d9bf928a56506fd2242`) merged at `6580c899609af8b58ef7630e3dc739acf13c2057`; PR CI run `50433375943` and `main` CI run `50433500645` succeeded |
| ANCHOR-SEC-001 | Merged (`0b2c3f0`) | PR #4 merged at `0b2c3f0`; foundation security and release-readiness audit ([audit report](audits/ANCHOR-SEC-001.md)) |
| ANCHOR-SEC-002 | Implemented, pending review | Migrated to SvelteKit `3.5.3`, `@sveltejs/adapter-cloudflare` `10.0.1`, `vite` `8.4.4`, `typescript` `7.1.2`, and `vitest` `5.1.2` with exact pins ([ADR-005](adr/005.md)); `bun audit` reports **0 vulnerabilities** (down from 12); internal Worker asset exposure verified (`404`, no leak) |
| 0.1.0 release audit | Pending independent review | Stop for Dante's review and maintainer decision on license (pending; not open-source licensed), dependency remediation, and release |

## Observed CI evidence

- **PR #2 CI run**: https://github.com/juliannGabrielDev/anchor/actions/runs/50431465057 (head `a133e20b8ae242901535e41e78118cdb5401c193`) — `Quality (check, test, build)`, `Chromium E2E`, and `Worker Smoke (Wrangler)` succeeded (`svelte-check`: 0 errors/0 warnings, Vitest: 2 files / 14 passed, Playwright Chromium: 4 passed, Wrangler SSR smoke: HTTP 200 with expected `lang` and copy for `/?lang=en` and `/?lang=es`).
- **`main` CI run**: https://github.com/juliannGabrielDev/anchor/actions/runs/50431942924 (merge `3bcb77905f5f47738863c9cdae4a62fbe8918ebb`) — all three jobs succeeded with the same counts (`2` test files / `14` Vitest tests, `4` Chromium E2E tests, `/?lang=en` and `/?lang=es` SSR smoke checks passing).
- **PR #2 artifact metadata**: `playwright-diagnostics` (ID `17285899650`, 7-day retention). Archive contents have not been manually inspected.

## Current risks, mitigations, and unknowns

- **Local Windows `workerd` compatibility**: Earlier local runs on Windows/Node `v26.13.1` failed to spawn `workerd` (`Error: spawn UNKNOWN`). `playwright.config.ts` keeps `ANCHOR_DISABLE_PLATFORM_PROXY=1` on `vite preview` for local E2E reliability. The separate `worker-smoke` job runs the real built Worker without that override on Linux CI, and PR #2 also reported a passing local `bun run test:worker` run after adding `compatibility_flags: ["nodejs_compat"]` and ephemeral port allocation.
- **Biome `1.9.4` Svelte limitation**: `**/*.svelte` files are excluded from Biome to avoid its `$props()` panic and are checked by `svelte-check`.
- **Blocked postinstall**: Bun blocks `@biomejs/biome@1.9.4`'s postinstall script by default; Biome runs cleanly without trusting it.
- **CI deprecation warning**: `actions/setup-node` on Node `22.24.0` emits a non-blocking `[DEP0040]` `punycode` warning.
- **Branch protection & license**: Repository branch-protection rules and open-source licensing remain unverified/pending.
- **Browser coverage**: Playwright E2E currently runs on Chromium only.
