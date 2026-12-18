# Target architecture

One SvelteKit Worker serves the account UI and identity endpoints. Routes handle HTTP, server modules coordinate identity operations and D1 stores central state. Bun manages local tooling. The first milestone only establishes the application shell.

1. A registered client starts authorization with PKCE.
2. Anchor authenticates the user when needed and requests consent.
3. The client backend exchanges a single-use code and validates identity.
4. The client maps issuer and subject to a local account and creates its own session.

Local logout, central logout and grant revocation have distinct effects. Explain remaining sessions to users.

## Integration criteria
Test exact registered callbacks, consent, issuer and subject mapping, rejection of reused codes and wrong audiences, SSO across independent clients and separate local logout, central logout and revocation. Provide discovery, keys and tested integration examples. Support GitHub, verified explicit linking, device sessions and account deletion. Defer passwords, passkeys, MFA, administration and SDK.