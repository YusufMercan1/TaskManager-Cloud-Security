# Security notes

## Implemented security controls
- Public access is limited to account registration, login, API documentation, and the health endpoint.
- Users can access or delete only their own account through `/api/users/me`; arbitrary user-ID access is not exposed.
- Tasks are scoped to the authenticated user. Foreign task IDs return not-found rather than revealing another user's resource.
- Passwords are hashed with BCrypt strength 12. Registration requires a strong password and enforces BCrypt's 72-byte input limit.
- JWTs are signature-verified and expiration-checked. Requests using a token for a deleted account are rejected after the account lookup.
- Signing keys and database settings are supplied through environment variables. Actuator exposes health only and hides details.
- Generic server errors do not return exception details; unexpected errors are logged server-side.
- Docker runtime uses a non-root account.
- GitHub Actions runs Maven verification, CodeQL, and Dependency Review for pull requests.
- Login attempts are limited in-memory per application instance: five failed attempts within a 15-minute window.

## Local environment variables
Required: `DB_URL`, `DB_USERNAME`, `DB_PASSWORD`, `JWT_SECRET`. Optional: `JWT_EXPIRATION_MS` (default `3600000`).

Generate a fresh random JWT key locally and keep it out of Git and chat. Never reuse a key that has been exposed.

## Limitations and production requirements
- The login limiter is per-instance and keyed by the direct remote IP. It resets on restart and is not shared across instances. Use a distributed limiter at a trusted API gateway or reverse proxy before internet exposure. Do not trust forwarded IP headers unless they are set by a trusted proxy and configured accordingly.
- The in-memory limiter is a basic abuse-control measure, not a substitute for a distributed edge control or account-level protections.
- Add structured security audit logging, monitoring, and alerting.
- Replace `spring.jpa.hibernate.ddl-auto=update` with versioned database migrations before production.
- Configure HTTPS, database network isolation, backups, monitoring, and secret rotation in the deployment environment.
- Pin GitHub Actions to immutable commit SHAs and configure branch protection for a hardened supply chain.
- Restrict or disable public API documentation in production if it is not required.
- Pin container images by digest and scan images and dependencies as part of the release process.

## Frontend integration notes
- The React frontend sends the JWT explicitly in the `Authorization: Bearer` request header and stores it in browser `sessionStorage` for the current tab session.
- `sessionStorage` is accessible to JavaScript running on the origin; it does not protect a token from successful XSS. Apply a suitable Content Security Policy, avoid unsafe HTML injection, keep dependencies updated, and reassess token handling before production.
- Spring Security currently ignores CSRF checks for `/api/**`. This relies on the API using explicit bearer headers rather than browser-automatically-attached cookies. If cookie-based authentication is introduced, revisit CSRF protection before deployment.
