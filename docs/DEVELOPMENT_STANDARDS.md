# Development workflow

Start from a clean main after the initial documentation commit. Create one branch per task, for example chore/anchor-init-001. Use Conventional Commits and include the task ID in the PR.

Keep diffs scoped. Include reproduction steps, test output summaries, limitations and documentation impact. Require independent review and passing configured checks before squash merge. Until CI lands, attach local results.

Use SemVer. Before each release review the diff, test evidence, dependencies, threat model, changelog and rollback procedure. Keep private continuity notes outside Git.