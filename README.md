# Task Manager

Spring Boot 3.5 / Java 21 REST API with MySQL, BCrypt password hashing, JWT authentication, per-user task authorization, and Swagger UI.

## Local run (Windows PowerShell)

Set these User environment variables (use your own values): `DB_URL`, `DB_USERNAME`, `DB_PASSWORD`, `JWT_SECRET`. `JWT_SECRET` must be a newly generated random value of at least 32 bytes. Do not reuse a secret that has ever been committed or shared.

For the current PowerShell session, load User variables:

```powershell
$env:DB_URL = [Environment]::GetEnvironmentVariable("DB_URL", "User")
$env:DB_USERNAME = [Environment]::GetEnvironmentVariable("DB_USERNAME", "User")
$env:DB_PASSWORD = [Environment]::GetEnvironmentVariable("DB_PASSWORD", "User")
$env:JWT_SECRET = [Environment]::GetEnvironmentVariable("JWT_SECRET", "User")
```

Then run:

```powershell
.\mvnw.cmd test
.\mvnw.cmd spring-boot:run
```

Swagger UI: `http://localhost:8080/swagger-ui/index.html`

## Docker Compose

Copy `.env.example` to `.env`, replace all placeholder values, then run `docker compose up --build`. The API is bound to `127.0.0.1:8080` only.

## Main endpoints

- `POST /api/users` – public registration
- `POST /api/auth/login` – public login, returns a JWT
- `GET /api/users/me` – authenticated user's profile
- `DELETE /api/users/me` – delete authenticated user's account
- `/api/tasks/**` – authenticated, owner-scoped task operations

See `docs/SECURITY.md` and `docs/THREAT-MODEL.md` for security controls and remaining production work.
