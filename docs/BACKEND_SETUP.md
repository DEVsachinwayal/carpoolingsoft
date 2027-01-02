# YATRIO Backend & Full-Stack Setup Guide

## Prerequisites
- **Option A (Recommended):** Docker Desktop (includes everything — builds Java 21 with Maven inside containers and starts PostgreSQL + PostGIS automatically).
- **Option B (Local dev):** Java 21, Maven 3.9+, PostgreSQL 16 + PostGIS, and Node.js 18+.

## 1. Run the Backend with Docker Compose

From the repository root (`YATRIO/`):

```bash
cp .env.example .env
docker compose up --build
```

Verify containers are healthy:
- Eureka Dashboard: `http://localhost:8761`
- API Gateway health: `http://localhost:8080/actuator/health`
- AI Service status: `http://localhost:8080/api/ai/status`

> First build downloads Maven dependencies and may take a few minutes.

## 2. Connect the React Frontend to the Backend

Create `frontend/.env` (from `frontend/.env.example`):

```env
VITE_USE_BACKEND=true
VITE_API_URL=http://localhost:8080
```

Then run the frontend:
```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173`.

To run the frontend in standalone demo mode without starting Docker/PostgreSQL, leave `VITE_USE_BACKEND=false` (or omit `frontend/.env`).

## 3. Running Tests

With Maven installed locally:
```bash
cd backend
mvn clean test
```

Without local Maven (using Docker):
```bash
docker run --rm -v "${PWD}/backend:/app" -w /app maven:3.9-eclipse-temurin-21 mvn clean test
```

## 4. Seeded Dev Accounts (`SPRING_PROFILES_ACTIVE=dev`)
- Passenger/Driver account: `user@yatrio.in` / `user123`
- Admin account: `admin@yatrio.in` / `admin123`

## 5. Testing End-to-End Flow with Postman / Swagger
1. `POST http://localhost:8080/api/auth/register` or `login` → copy `token`.
2. Add a vehicle (`POST /api/vehicles`) with `type: "car"`, `name: "Maruti Swift Dzire"`, `seats: 4` (or `type: "bike"`, `seats: 1` — verify `seats: 2` is rejected!).
3. Confirm it returns `verificationStatus: "not_submitted"` (or `"pending_verification"` if RC/insurance entered), `approved: false`, and `eligibleToPublish: true`.
4. Publish a ride (`POST /api/rides`) **without** waiting for manual admin approval. Verify expired RC/insurance or a paused region blocks publishing with a clear error.
5. Register/login as a second user, search for the ride, and request a seat (`POST /api/bookings`).
6. Driver accepts (`POST /api/bookings/{id}/accept`) → verify `seatsBooked` increased atomically.
7. Log in as `admin@yatrio.in` and independently verify/reject/mark-expired vehicles (`PATCH /api/admin/vehicles/{id}/verification`) and documents (`PATCH /api/admin/documents/{id}`).
8. Try `POST /api/ai/search` with `"Find a car ride from Pune to Mumbai tomorrow under Rs. 500"`.
