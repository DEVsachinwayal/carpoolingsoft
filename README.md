# YATRIO

> **Share the road. Split the cost.**

Global **carpooling and bikepooling** platform organized into separate **frontend** (React JSX + Vite + Tailwind CSS) and **backend** (Java 21 + Spring Boot 3.4 microservices + PostgreSQL/PostGIS) sections.

## Project Structure

```text
YATRIO/
├── frontend/                  # React (JSX) + Vite + Tailwind CSS
├── backend/
│   ├── yatrio-common/         # Shared JWT security & exception handling
│   ├── discovery-server/      # Eureka Server (:8761)
│   ├── api-gateway/           # Spring Cloud Gateway (:8080)
│   ├── user-service/          # Auth, JWT, profiles, documents (:8081)
│   ├── ride-service/          # Vehicles, rides, seat locks, regions (:8082)
│   ├── booking-service/       # Bookings, payments, reviews, complaints (:8083)
│   ├── communication-service/ # Notifications, WebSocket chat, email (:8084)
│   ├── ai-service/            # Natural language ride search (:8085)
│   ├── Dockerfile             # Shared multi-stage Maven + Temurin 21 image
│   ├── pom.xml
│   └── README.md
├── database/
│   ├── init-databases.sql     # Creates all 4 Postgres DBs + PostGIS extension
│   └── README.md
├── docs/
│   ├── ARCHITECTURE.md
│   ├── DATABASE_DESIGN.md
│   ├── API_DOCUMENTATION.md
│   ├── SERVICE_COMMUNICATION.md
│   ├── SECURITY.md
│   └── BACKEND_SETUP.md
├── docker-compose.yml
├── .env.example
└── README.md
```

## Quick Start

### 1. Frontend

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173`.
Copy `frontend/.env.example` to `frontend/.env` (`VITE_USE_BACKEND=true`) to connect to the live API Gateway at `http://localhost:8080`. Without it, the frontend runs in standalone demo mode.

Build for production:

```bash
cd frontend
npm run build
```

### 2. Backend (Docker Compose)

```bash
cp .env.example .env
docker compose up --build
```

- API Gateway: `http://localhost:8080`
- Eureka Dashboard: `http://localhost:8761`
- Full setup, API docs, security & tests: see [docs/BACKEND_SETUP.md](docs/BACKEND_SETUP.md) and [backend/README.md](backend/README.md).
