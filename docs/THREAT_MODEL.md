# Initial threat model

These checks are planned unless explicitly verified in an audit or task report. Review the model when data flows change.

| Boundary | Risk | Evidence required |
| --- | --- | --- |
| Browser to Anchor | Session exposure | Cookie and logout tests |
| Provider to Anchor | Incorrect account linking | Explicit verification and rejection tests |
| Anchor to client | Misrouted identity | Exact callback and audience tests |
| Client to game | Dependency outage | PIN entry and active game continuity |
| Local development to Git | Secret disclosure | Review staged files and artifacts |
| Environment selection | Accidental remote/production mutation | Fail-closed `ANCHOR_ENV` and staging UUID validation unit tests |
| Staging exposure (anonymous / assets) | Unauthorized access to SSR, static JS/CSS, or future auth paths | Worker entrypoint wrapper + `assets.run_worker_first: true` ([ADR-006](adr/006.md)); rejects anonymous/malformed/missing-secret requests (`401`/`503`, `private, no-store`); remote proof pending |
| Staging alternate URLs | Bypass via Version URLs (`preview_urls`), separate Previews, or custom routes | `preview_urls: false` enforced by `assertStagingWranglerConfig` and remote verification that Preview URLs and alternate hosts are disabled |
| Staging shared-secret limitations | Replayable static secrets, browser Basic caching, no per-user audit | Separate ≥256-bit secrets (`ANCHOR_STAGING_BASIC_PASSWORD` and `ANCHOR_STAGING_SERVICE_TOKEN`), constant-time SHA-256 comparison, manual rotation procedure, and strict single-maintainer scope |
| Service header & OAuth coexistence | Credential leakage or fallback to Basic auth | `X-Anchor-Staging-Token` stripped before delegation, `Authorization` preserved unchanged, invalid service token never falls back to Basic |
| Gate vs. app authorization | Treating staging admission as Anchor identity/session | Anchor session, OAuth client auth, PKCE `S256`, and scopes validated independently inside `AUTH-001`/`AUTH-002` |
