# Project status

`v0.1.0` Foundations prerelease is published (`8e4a0b84578e71673b5e88ab6d9645034c9bfef6`, tag `v0.1.0`, PR #6). `v0.2.0` Core Infrastructure prerelease is **published** (`ae9b154888ea63442fa0f0a220fd5b41ad01624e`, tag `v0.2.0`, closing PR #9, CI [`50555981442`](https://github.com/juliannGabrielDev/anchor/actions/runs/50555981442) passed Quality, Chromium E2E, and Worker Smoke). `v0.3.0` Identity Infrastructure is in progress on `ANCHOR-SEC-004` (staging-only Worker admission gate deployed and verified live on `anchor-staging`, pending final review/merge). No authentication, OIDC implementation, production identity schema, production resources, or license exists yet.

## v0.1.0 — Foundations (published)

| Task | State | Verified evidence |
| --- | --- | --- |
| ANCHOR-INIT-001 | Completed (PR #1, `07eb2f0`) | Merged at `07eb2f0e6e917dc905ff616d0cc6259a4b199165`; bilingual shell and local checks verified |
| ANCHOR-OPS-001 | Completed (PR #2, `3bcb779`) | Merged at `3bcb77905f5f47738863c9cdae4a62fbe8918ebb`; PR CI [`50431465057`](https://github.com/juliannGabrielDev/anchor/actions/runs/50431465057) and `main` CI [`50431942924`](https://github.com/juliannGabrielDev/anchor/actions/runs/50431942924) succeeded |
| ANCHOR-DOCS-001 | Completed (PR #3, `6580c89`) | Merged at `6580c899609af8b58ef7630e3dc739acf13c2057`; PR CI [`50433375943`](https://github.com/juliannGabrielDev/anchor/actions/runs/50433375943) and `main` CI [`50433500645`](https://github.com/juliannGabrielDev/anchor/actions/runs/50433500645) succeeded |
| ANCHOR-SEC-001 | Completed (PR #4, `0b2c3f0`) | Merged at `0b2c3f07f2fefc5dd98e04c6140de402ece051ce`; audit report [`docs/audits/ANCHOR-SEC-001.md`](audits/ANCHOR-SEC-001.md); `main` CI [`50436680827`](https://github.com/juliannGabrielDev/anchor/actions/runs/50436680827) succeeded |
| ANCHOR-SEC-002 | Completed (PR #5, `cb7e951`) | Merged at `cb7e9513518ff783cab4eceb5485a6f7e956345a`; SvelteKit `3.5.3` migration ([ADR-005](adr/005.md)), `bun audit` 0 vulnerabilities; PR CI [`50439342915`](https://github.com/juliannGabrielDev/anchor/actions/runs/50439342915) and `main` CI [`50439661335`](https://github.com/juliannGabrielDev/anchor/actions/runs/50439661335) succeeded |
| v0.1.0 Foundations prerelease | Published (PR #6, `8e4a0b8`) | Tag [`v0.1.0`](https://github.com/juliannGabrielDev/anchor/releases/tag/v0.1.0) at `8e4a0b84578e71673b5e88ab6d9645034c9bfef6`; `main` CI [`50440521420`](https://github.com/juliannGabrielDev/anchor/actions/runs/50440521420) succeeded; **license pending** |

## v0.2.0 — Core Infrastructure (published)

| Task | State | Verified evidence |
| --- | --- | --- |
| ANCHOR-DB-001 | Completed (PR #7, `a910464`) | Merged at `a910464d9809d990a02739314e3a7c5fbb94d9b5`; `main` CI [`50544549251`](https://github.com/juliannGabrielDev/anchor/actions/runs/50544549251) succeeded (Quality, Chromium E2E, Worker Smoke, local D1 integration) |
| ANCHOR-DB-002 | Completed (PR #8, `72d07c0`) | Merged at `72d07c0e4fe47f80093a2642e5474a7ee420a471`; `main` CI [`50554123824`](https://github.com/juliannGabrielDev/anchor/actions/runs/50554123824) succeeded; staging migrated twice, deployed twice (`647d45bf` → `591f5614`) to a provisional `workers.dev` staging URL, synthetic probe persisted via administrative D1 queries and cleaned up |
| ANCHOR-SEC-003 / v0.2.0 | Published (PR #9, `ae9b154`) | Tag [`v0.2.0`](https://github.com/juliannGabrielDev/anchor/releases/tag/v0.2.0) at `ae9b154888ea63442fa0f0a220fd5b41ad01624e`; audit report [`docs/audits/ANCHOR-SEC-003.md`](audits/ANCHOR-SEC-003.md); CI [`50555981442`](https://github.com/juliannGabrielDev/anchor/actions/runs/50555981442) passed Quality, Chromium E2E, and Worker Smoke |

## v0.3.0 — Identity Infrastructure (in progress)

| Task | State | Verified evidence / notes |
| --- | --- | --- |
| ANCHOR-SEC-004 | Verified on staging (`chore/anchor-sec-004`, pending review/PR) | [ADR-006](adr/006.md): Cloudflare Access rejected (payment details on Free onboarding). Staging-only Worker admission gate (`staging-gate.mjs`, native `timingSafeEqual`, `assets.run_worker_first: true`, `preview_urls: false`) deployed to `anchor-staging` (version `f866eaba`). Preview URLs disabled; both 256-bit Worker Secrets provisioned; 26/26 live checks verified (401/200/404, `private, no-store`, alternate URLs 404). `test:staging-gate` wired into CI |
| ANCHOR-AUTH-001 | Planned | Identity Foundation: deployed Worker D1/Drizzle CRUD, Better Auth (conditional), Google-only sign-in (ADR-007 pending) |
| ANCHOR-AUTH-002 | Planned | OIDC Provider validation with Authorization Code + PKCE `S256` and local `apps/oidc-test-client` (ADR-008 pending) |
| ANCHOR-SEC-005 | Planned | Closing `v0.3.0` security audit |

### Approved `v0.3.0` planning direction (not yet implemented)

- Staging access restricted via a lightweight staging-only Worker admission gate (HTTPS Basic Auth for the maintainer alone + separate `X-Anchor-Staging-Token` header for future backchannel requests), retaining `workers.dev` provisionally with no public bypass exceptions and no Zero Trust payment enrollment.
- Better Auth and OAuth Provider remain conditional on staging proof with SvelteKit 3, D1, and Drizzle; all direct dependency versions pinned exactly. Google-only in `v0.3.0`; no custom passwords.
- Internal user ID independent of email/provider ID; minimum identity fields; explicit authenticated account linking; avoid retaining Google tokens unless strictly necessary.
- Session target: 7 days sliding with 30-day absolute max. OIDC access token target: 15 minutes, no refresh tokens during proof.
- Authorization Code + PKCE `S256`, scopes `openid profile email`, manual restricted client registration, exact redirect URIs. No dynamic public registration.

## Current notes & limitations

- **License pending**: Anchor does not have a `LICENSE` file yet per maintainer decision. It is not open-source licensed.
- **No runtime identity features**: Authentication, OIDC, and production identity schema remain planned for `ANCHOR-AUTH-001`/`002`.
- **Staging D1 proof distinction**: Prior `ANCHOR-DB-002` evidence validated remote D1 persistence via authenticated administrative queries. Drizzle CRUD executed inside the deployed Worker remains unverified until `ANCHOR-AUTH-001`.
- **`ADR-004` stays `Conditional`**: Pending deployed-Worker Drizzle CRUD, Google sign-in, Better Auth, and OAuth Provider with PKCE proof on staging.
- **Zero Trust not enabled**: Cloudflare Zero Trust onboarding requires payment details even on Free and is intentionally skipped for `v0.3.0` per maintainer decision. `anchor-staging` Preview URLs are disabled and Custom Domains / Routes are None.
- **Biome `1.9.4` Svelte exclusion**: `**/*.svelte` files are excluded from Biome (to avoid its `$props()` panic) and verified by `svelte-check`.
- **Local Windows Playwright workaround**: `playwright.config.ts` sets `ANCHOR_DISABLE_PLATFORM_PROXY=1` on `vite preview`; `worker-smoke` and `test:db` run without that override.
- **Browser coverage**: Playwright E2E currently runs on Chromium only.
- **CI deprecation warning**: `actions/setup-node` on Node `22.24.0` emits a non-blocking `[DEP0040]` `punycode` warning.
