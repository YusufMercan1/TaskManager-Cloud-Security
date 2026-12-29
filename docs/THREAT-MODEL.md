# Task Manager – STRIDE threat model (initial)

## Assets
- User identity data (name and email)
- Password hashes
- JWT signing secret and issued access tokens
- User tasks and task ownership relationships
- Database credentials and application configuration

## Trust boundaries
- Internet/client to REST API
- JWT authentication filter to application services
- Application to MySQL
- CI workflow to build artifacts and container registry

## STRIDE threats and controls

| STRIDE | Threat | Planned/current control |
|---|---|---|
| Spoofing | Attacker forges or reuses a token | HMAC-signed JWT validation, expiration, secret outside source code |
| Tampering | User changes another user's task | Task ownership check on read/update/delete |
| Repudiation | Security actions cannot be investigated | Add structured audit/security event logging before production |
| Information disclosure | Public endpoint exposes user directory | Removed directory endpoint; `/api/users/me` requires authentication |
| Denial of service | Repeated login attempts or expensive requests | Add edge-level rate limiting before production; current app needs distributed limiter |
| Elevation of privilege | User changes/deletes another account | Self-service profile/delete only; no arbitrary user ID endpoint |

## Remaining production work
- Add distributed login/API rate limiting at gateway or reverse proxy.
- Add structured security audit events without passwords, tokens, or secrets.
- Use TLS, private database networking, managed identity and secret vault in Azure.
- Add formal role model only if administrative functionality is introduced.
- Validate schema migrations and backup/restore procedures.
