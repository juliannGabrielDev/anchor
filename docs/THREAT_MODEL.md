# Initial threat model

These checks are planned. Review the model when data flows change.

| Boundary | Risk | Evidence required |
| --- | --- | --- |
| Browser to Anchor | Session exposure | Cookie and logout tests |
| Provider to Anchor | Incorrect account linking | Explicit verification and rejection tests |
| Anchor to client | Misrouted identity | Exact callback and audience tests |
| Client to game | Dependency outage | PIN entry and active game continuity |
| Local development to Git | Secret disclosure | Review staged files and artifacts |
| Environment selection | Accidental remote/production mutation | Fail-closed `ANCHOR_ENV` and staging UUID validation unit tests |
| Staging exposure | Unauthorized access to future auth flows | Restrict staging access before `v0.3.0` real authentication |