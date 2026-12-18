# Conceptual data model

No schema has been applied. Reconcile these concepts with the selected provider before writing migrations.

- A user can own several verified provider identities and device sessions.
- A registered application owns its redirect URIs and requested scopes.
- A grant connects one user to one application and its approved scopes.
- Clients retain their own issuer and subject mappings, roles and business data.

Before implementation decide retention, deletion effects, uniqueness constraints and revocation behavior.