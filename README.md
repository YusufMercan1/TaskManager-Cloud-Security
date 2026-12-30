# Task Manager — Full-stack Cloud Security Project

A full-stack task management application with a Spring Boot REST API, React + TypeScript frontend, MySQL, Docker Compose, and security-focused CI checks.

## Stack
- **Backend:** Java 21, Spring Boot, Spring Security, JWT, Spring Data JPA
- **Frontend:** React, TypeScript, Vite
- **Database:** MySQL 8.4
- **Containers:** Docker Compose; Nginx serves the frontend and reverse-proxies `/api` to the backend
- **Quality/security:** Maven tests, GitHub Actions, CodeQL, dependency review

## Run with Docker Compose

1. Copy `.env.example` to `.env`.
2. Set strong, unique values for `DB_PASSWORD`, `MYSQL_ROOT_PASSWORD`, and `JWT_SECRET`. The JWT secret must meet the backend's configured signing-key requirements.
3. Start the stack:

   ```bash
   docker compose up --build -d
   ```

4. Open **http://localhost:3000**. The Spring Boot API is available through the frontend's `/api` reverse proxy. The backend is also bound to `127.0.0.1:8080` for local development and API testing.
5. Create an account from the Register screen, then sign in.

Useful commands:

```bash
docker compose ps
docker compose logs -f app
docker compose logs -f frontend
docker compose down
```

## Run frontend separately for development

Start the backend and database as described in the existing backend setup, then:

```bash
cd frontend
npm install
npm run dev
```

Vite runs on **http://localhost:5173** and proxies `/api` requests to `http://localhost:8080`.

Build the frontend:

```bash
npm run build
```

## API integration
The frontend uses the existing API routes:
- `POST /api/users` — registration
- `POST /api/auth/login` — login (returns a JWT string)
- `GET /api/users/me` — current profile
- `GET/POST /api/tasks` — list/create tasks
- `PUT/DELETE /api/tasks/{id}` — update/delete tasks

The JWT is kept in `sessionStorage` and sent as an `Authorization: Bearer` header. This is a practical demo integration, not a claim that browser token storage eliminates XSS risk. For a production deployment, review the authentication design and browser threat model before exposing the app publicly. Do not use real or reused passwords in a demo environment.

## Project layout

```text
TaskManager-Cloud-Security/
├── frontend/                 # React + TypeScript + Vite
│   ├── src/
│   ├── nginx/
│   └── Dockerfile
├── src/                      # Spring Boot backend
├── docs/                     # Security documentation and threat model
├── .github/workflows/        # CI and security checks
├── compose.yaml
└── Dockerfile
```

## Security notes
See [docs/SECURITY.md](docs/SECURITY.md) and [docs/THREAT-MODEL.md](docs/THREAT-MODEL.md). The API currently exempts `/api/**` from CSRF checks in the Spring Security configuration. This is appropriate only while authentication is exclusively supplied explicitly in the Authorization bearer header and not automatically attached by the browser (for example, via cookies). Reassess this if the authentication mechanism changes. The in-memory login rate limiter is per application instance and is not a distributed production rate limiter.

## Productivity workspace

The React workspace includes an overview dashboard, task list with search/filter/sorting, a drag-and-drop Kanban board, a due-date calendar, a 25-minute focus timer, task/category analytics, a keyboard command palette (`Ctrl+K` / `Cmd+K`), light/dark appearance, and an account Security Center.

Tasks support four priority levels (`LOW`, `MEDIUM`, `HIGH`, `CRITICAL`), a category, and an optional due date. These fields are stored by the Spring Boot API and returned with each task. Existing task rows are compatible: missing priority/category values are displayed with safe defaults.

The Security Center deliberately reports only capabilities implemented by this application. It does not claim to provide MFA, login history, or a live security audit.
