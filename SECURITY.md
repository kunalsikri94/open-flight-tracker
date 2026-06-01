# Security Policy

Do not commit credentials, cookies, session tokens, browser profiles, local data, or screenshots containing private information.

Supported secret locations:

- `.env`
- `.env.local`
- deployment secret manager

These files are ignored by git. The public repository should only include `.env.example` with blank placeholder values.

Report security issues privately to the repository maintainer.
