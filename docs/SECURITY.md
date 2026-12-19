# Public repository policy

Use synthetic fixtures and placeholder examples. Keep environment values, tokens, session cookies, keys, local databases and private notes out of Git, logs and test artifacts. Inspect staged changes before publication.

Separate development, staging and production resources. Default safely to local development; require explicit validated target selection for remote operations and keep production disabled until authorized. Restrict staging access before introducing real authentication or personal data. Never commit real account IDs, database UUIDs, tokens, or local state. Review any new identity dependency before adoption. Record verification evidence without personal data. A private reporting channel must be defined before production.