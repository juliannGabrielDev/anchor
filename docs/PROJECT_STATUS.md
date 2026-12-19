# Project status

`v0.1.0` Foundations prerelease is published (`8e4a0b84578e71673b5e88ab6d9645034c9bfef6`, tag `v0.1.0`, PR #6). `v0.2.0` Core Infrastructure prerelease is **prepared and pending final review** (`ANCHOR-SEC-003`, not yet tagged or published). Both `ANCHOR-DB-001` and `ANCHOR-DB-002` are merged into `main` with passing CI. No authentication, OIDC implementation, production identity schema, production resources, or license exists yet.

## v0.1.0 — Foundations (published)

| Task | State | Verified evidence |
| --- | --- | --- |
| ANCHOR-INIT-001 | Completed (PR #1, `07eb2f0`) | Merged at `07eb2f0e6e917dc905ff616d0cc6259a4b199165`; bilingual shell and local checks verified |
| ANCHOR-OPS-001 | Completed (PR #2, `3bcb779`) | Merged at `3bcb77905f5f47738863c9cdae4a62fbe8918ebb`; PR CI [`50431465057`](https://github.com/juliannGabrielDev/anchor/actions/runs/50431465057) and `main` CI [`50431942924`](https://github.com/juliannGabrielDev/anchor/actions/runs/50431942924) succeeded |
| ANCHOR-DOCS-001 | Completed (PR #3, `6580c89`) | Merged at `6580c899609af8b58ef7630e3dc739acf13c2057`; PR CI [`50433375943`](https://github.com/juliannGabrielDev/anchor/actions/runs/50433375943) and `main` CI [`50433500645`](https://github.com/juliannGabrielDev/anchor/actions/runs/50433500645) succeeded |
| ANCHOR-SEC-001 | Completed (PR #4, `0b2c3f0`) | Merged at `0b2c3f07f2fefc5dd98e04c6140de402ece051ce`; audit report [`docs/audits/ANCHOR-SEC-001.md`](audits/ANCHOR-SEC-001.md); `main` CI [`50436680827`](https://github.com/juliannGabrielDev/anchor/actions/runs/50436680827) succeeded |
| ANCHOR-SEC-002 | Completed (PR #5, `cb7e951`) | Merged at `cb7e9513518ff783cab4eceb5485a6f7e956345a`; SvelteKit `3.5.3` migration ([ADR-005](adr/005.md)), `bun audit` 0 vulnerabilities; PR CI [`50439342915`](https://github.com/juliannGabrielDev/anchor/actions/runs/50439342915) and `main` CI [`50439661335`](https://github.com/juliannGabrielDev/anchor/actions/runs/50439661335) succeeded |
| v0.1.0 Foundations prerelease | Published (PR #6, `8e4a0b8`) | Tag [`v0.1.0`](https://github.com/juliannGabrielDev/anchor/releases/tag/v0.1.0) at `8e4a0b84578e71673b5e88ab6d9645034c9bfef6`; `main` CI [`50440521420`](https://github.com/juliannGabrielDev/anchor/actions/runs/50440521420) succeeded; **license pending** |

## v0.2.0 — Core Infrastructure (prepared, pending review)

| Task | State | Verified evidence |
| --- | --- | --- |
| ANCHOR-DB-001 | Completed (PR #7, `a910464`) | Merged at `a910464d9809d990a02739314e3a7c5fbb94d9b5`; `main` CI [`50544549251`](https://github.com/juliannGabrielDev/anchor/actions/runs/50544549251) succeeded (Quality, Chromium E2E, Worker Smoke, local D1 integration) |
| ANCHOR-DB-002 | Completed (PR #8, `72d07c0`) | Merged at `72d07c0e4fe47f80093a2642e5474a7ee420a471`; `main` CI [`50554123824`](https://github.com/juliannGabrielDev/anchor/actions/runs/50554123824) succeeded; staging migrated twice, deployed twice (`647d45bf` → `591f5614`) to a provisional `workers.dev` staging URL, synthetic probe persisted and cleaned up |
| ANCHOR-SEC-003 | Prepared on `chore/anchor-sec-003`, pending review | Audit report [`docs/audits/ANCHOR-SEC-003.md`](audits/ANCHOR-SEC-003.md) (**GO** for `v0.2.0` Core Infrastructure prerelease only); do not tag or publish until reviewed and merged with green `main` CI |

## Current notes & limitations

- **License pending**: Anchor does not have a `LICENSE` file yet per maintainer decision. It is not open-source licensed.
- **No runtime identity features**: Authentication, OIDC, production identity schema, and staging deployments remain planned for `0.3.0+`.
- **Local-only D1 validation**: `ANCHOR-DB-001` validates a synthetic `infrastructure_probe` table locally in `workerd`. Remote D1, staging deployments, and Better Auth remain unvalidated ([ADR-004](adr/004.md)).
- **Biome `1.9.4` Svelte exclusion**: `**/*.svelte` files are excluded from Biome (to avoid its `$props()` panic) and verified by `svelte-check`.
- **Local Windows Playwright workaround**: `playwright.config.ts` sets `ANCHOR_DISABLE_PLATFORM_PROXY=1` on `vite preview`; `worker-smoke` and `test:db` run without that override.
- **Browser coverage**: Playwright E2E currently runs on Chromium only.
- **CI deprecation warning**: `actions/setup-node` on Node `22.24.0` emits a non-blocking `[DEP0040]` `punycode` warning.
