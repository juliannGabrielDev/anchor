# Project status

Target milestone 0.1.0. `ANCHOR-INIT-001` is merged into `main` via PR #1 (`07eb2f0e6e917dc905ff616d0cc6259a4b199165`). `ANCHOR-OPS-001` is implemented locally on branch `chore/anchor-ops-001` and awaiting independent review and remote GitHub Actions verification. No passing CI run is claimed yet. Local Playwright smoke tests use `ANCHOR_DISABLE_PLATFORM_PROXY=1` because Windows `workerd` spawning fails with `Error: spawn UNKNOWN`; the Linux CI `worker-smoke` job verifies the actual Worker under Wrangler/workerd.

| Task | State | Exit condition |
| --- | --- | --- |
| ANCHOR-INIT-001 | Merged (`07eb2f0`) | PR #1 merged into `main`; local checks passed |
| ANCHOR-OPS-001 | Pending review | Pull request checks run in GitHub Actions |
| ANCHOR-DOCS-001 | Planned | Audit docs against actual commands and structure |

After review, record the branch, PR, verified commit, check results and next task. Audit before tagging.