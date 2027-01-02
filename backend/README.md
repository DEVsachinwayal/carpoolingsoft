# YATRIO Backend (Java 21 + Spring Boot 3.4 Microservices)

The YATRIO backend powers carpooling and bikepooling features using a clean, beginner-friendly Spring Boot microservices architecture backed by PostgreSQL + PostGIS.

## Modules

| Module | Port | Database | Responsibility |
| --- | --- | --- | --- |
| `yatrio-common` | — | — | Shared JWT filter/service, `AuthUser`, `ApiException`, `GlobalExceptionHandler` |
| `discovery-server` | `8761` | — | Netflix Eureka service registry |
| `api-gateway` | `8080` | — | Single entry point (Spring Cloud Gateway) + CORS |
| `user-service` | `8081` | `yatrio_users` | Registration, login, BCrypt, JWT, profiles, documents, password reset |
| `ride-service` | `8082` | `yatrio_rides` (PostGIS) | Vehicles (manual approval), rides, search/filter/sort, seat locks, regions |
| `booking-service` | `8083` | `yatrio_bookings` | Bookings, transactions, Razorpay HMAC verification, reviews, complaints |
| `communication-service` | `8084` | `yatrio_comms` | Notifications, ride messages, STOMP WebSocket, optional SMTP email |
| `ai-service` | `8085` | — | Natural language ride search (OpenFeign to `RIDE-SERVICE`, optional Gemini API) |

## Quick Start (Docker Compose)

1. Copy `.env.example` at the repo root to `.env` and adjust passwords/secrets.
2. Start everything:
   ```bash
   docker compose up --build
   ```
3. Useful URLs:
   - API Gateway: `http://localhost:8080`
   - Eureka Dashboard: `http://localhost:8761`
   - Swagger UI (per service): `http://localhost:8081/swagger-ui.html` … `8085/swagger-ui.html`

## Dev Accounts (`SPRING_PROFILES_ACTIVE=dev`)
Seeded by `DevDataSeeder` in `user-service`:
- User: `user@yatrio.in` / `user123` (override via `SEED_USER_PASSWORD`)
- Admin: `admin@yatrio.in` / `admin123` (override via `SEED_ADMIN_PASSWORD`)

## Local Maven Build & Tests (when Maven is installed)
```bash
cd backend
mvn clean test
```
Or via Docker without local Maven:
```bash
docker run --rm -v "${PWD}/backend:/app" -w /app maven:3.9-eclipse-temurin-21 mvn clean test
```

See the full guides under [`../docs/`](../docs/).
