# Project status

`v0.1.0` Foundations prerelease prepared (documentation PR pending review; not yet tagged or published). All five foundation tasks are merged into `main` with passing GitHub Actions CI. No authentication, OIDC implementation, D1 schema, staging deployment, or license exists yet.

| Task | State | Verified evidence |
| --- | --- | --- |
| ANCHOR-INIT-001 | Completed (PR #1, `07eb2f0`) | Merged at `07eb2f0e6e917dc905ff616d0cc6259a4b199165`; bilingual shell and local checks verified |
| ANCHOR-OPS-001 | Completed (PR #2, `3bcb779`) | Merged at `3bcb77905f5f47738863c9cdae4a62fbe8918ebb`; PR CI [`50431465057`](https://github.com/juliannGabrielDev/anchor/actions/runs/50431465057) and `main` CI [`50431942924`](https://github.com/juliannGabrielDev/anchor/actions/runs/50431942924) succeeded |
| ANCHOR-DOCS-001 | Completed (PR #3, `6580c89`) | Merged at `6580c899609af8b58ef7630e3dc739acf13c2057`; PR CI [`50433375943`](https://github.com/juliannGabrielDev/anchor/actions/runs/50433375943) and `main` CI [`50433500645`](https://github.com/juliannGabrielDev/anchor/actions/runs/50433500645) succeeded |
| ANCHOR-SEC-001 | Completed (PR #4, `0b2c3f0`) | Merged at `0b2c3f07f2fefc5dd98e04c6140de402ece051ce`; audit report [`docs/audits/ANCHOR-SEC-001.md`](audits/ANCHOR-SEC-001.md); `main` CI [`50436680827`](https://github.com/juliannGabrielDev/anchor/actions/runs/50436680827) succeeded |
| ANCHOR-SEC-002 | Completed (PR #5, `cb7e951`) | Merged at `cb7e9513518ff783cab4eceb5485a6f7e956345a`; SvelteKit `3.5.3` migration ([ADR-005](adr/005.md)), `bun audit` 0 vulnerabilities; PR CI [`50439342915`](https://github.com/juliannGabrielDev/anchor/actions/runs/50439342915) and `main` CI [`50439661335`](https://github.com/juliannGabrielDev/anchor/actions/runs/50439661335) succeeded |
| v0.1.0 Foundations prerelease | Prepared, pending review | Do not tag or publish until reviewed and approved by maintainer; **license pending** |

## Current notes & limitations

- **License pending**: Anchor does not have a `LICENSE` file yet per maintainer decision. It is not open-source licensed.
- **No runtime identity features**: Authentication, OIDC, D1 schema, and staging deployments are planned for `0.2.0+`.
- **Biome `1.9.4` Svelte exclusion**: `**/*.svelte` files are excluded from Biome (to avoid its `$props()` panic) and verified by `svelte-check`.
- **Local Windows Playwright workaround**: `playwright.config.ts` sets `ANCHOR_DISABLE_PLATFORM_PROXY=1` on `vite preview`; `worker-smoke` runs without that override.
- **Browser coverage**: Playwright E2E currently runs on Chromium only.
- **CI deprecation warning**: `actions/setup-node` on Node `22.24.0` emits a non-blocking `[DEP0040]` `punycode` warning.
