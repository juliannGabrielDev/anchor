# Development workflow

Start from a clean, updated `main`. Create one branch per task using a scoped prefix, for example `chore/anchor-ops-001` or `docs/anchor-docs-001`. Use Conventional Commits and include the task ID in the commit message and pull request.

Keep diffs scoped to the assigned task. Include reproduction steps, exact validation outputs, limitations, and documentation impact in each PR.

GitHub Actions (`.github/workflows/ci.yml`) runs three Linux jobs on pull requests targeting `main` and pushes to `main`:

- `quality` (`Quality (check, test, build)`)
- `e2e` (`Chromium E2E`)
- `worker-smoke` (`Worker Smoke (Wrangler)`)

CI workflows must use read-only `contents` permissions, `persist-credentials: false`, bounded timeouts, and immutable full commit SHA pins for external Actions.

Require independent review and passing CI checks before squash merge. Do not assume or document specific GitHub branch-protection settings unless separately verified.

Local validation commands (run from the repository root; `build` before `test:worker`):

```sh
bun install --frozen-lockfile
bun run check
bun run test
bun run build
bun run test:e2e
bun run test:worker
git diff --check
```

Use SemVer. Before each release, audit the diff, test evidence, dependencies, threat model, changelog, and rollback procedure. Keep private continuity notes outside Git.
