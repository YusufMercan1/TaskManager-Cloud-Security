# Security notes

## Implemented in this hardening pass
- Public access is limited to account registration, login, API documentation, and the health endpoint.
- User listing and arbitrary user-ID lookup/deletion have been removed. Users can access or delete only their own account through `/api/users/me`.
- Tasks remain scoped to the authenticated user; foreign task IDs return not-found rather than revealing another user's resource.
- Passwords are hashed with BCrypt strength 12. Registration requires 12–72 characters; email is normalized and duplicate registration returns HTTP 409.
- JWTs are signature-verified and expiration-checked; signing key must be supplied externally and be at least 32 bytes.
- Secrets and database settings are read from environment variables. Actuator exposes health only and hides details.
- Generic server errors do not return exception details.
- Docker runtime uses a non-root account. GitHub Actions runs tests, CodeQL, and dependency review on pull requests.

## Local environment variables
Required: `DB_URL`, `DB_USERNAME`, `DB_PASSWORD`, `JWT_SECRET`. Optional: `JWT_EXPIRATION_MS` (default 3600000).

Generate a fresh random JWT key locally and keep it out of Git and chat. The previously exposed key must not be reused.

## Not production-complete yet
- Login/API rate limiting is not implemented in the application. Add a distributed limiter at an API gateway/reverse proxy before internet exposure.
- Add structured security audit logging and alerting.
- Replace `ddl-auto=update` with versioned database migrations before production.
- Configure HTTPS, database network isolation, backups, monitoring and secret rotation in the deployment environment.
- Pin GitHub Actions to immutable commit SHAs and configure branch protection for a hardened supply chain.
- A basic in-memory per-IP login limiter blocks after five failed attempts within a 15-minute window. It resets on restart and is not shared across instances; replace with a distributed limiter at the gateway in production.
