# YATRIO Microservices Architecture

YATRIO is a **carpooling and bikepooling** platform (strictly people-sharing, no goods/parcel delivery). Every user account can act as both a **passenger** and a **driver**.

```mermaid
flowchart LR
    FE["React Frontend (Vite :5173)"] --> GW["API Gateway (:8080)"]
    GW --> US["user-service (:8081)"]
    GW --> RS["ride-service (:8082)"]
    GW --> BS["booking-service (:8083)"]
    GW --> CS["communication-service (:8084)"]
    GW --> AI["ai-service (:8085)"]

    BS -- "OpenFeign" --> RS
    AI -- "OpenFeign" --> RS

    US --> DB1[("yatrio_users")]
    RS --> DB2[("yatrio_rides + PostGIS")]
    BS --> DB3[("yatrio_bookings")]
    CS --> DB4[("yatrio_comms")]

    US -. register .-> EU["discovery-server / Eureka (:8761)"]
    RS -. register .-> EU
    BS -. register .-> EU
    CS -. register .-> EU
    AI -. register .-> EU
    GW -. discover .-> EU
```

## Why Each Service Exists

1. **`discovery-server` (Eureka):** Keeps a live phonebook of all running services so services find each other by logical name (`RIDE-SERVICE`) instead of hardcoded IPs.
2. **`api-gateway`:** Single public entry point (`:8080`) for the React app. Handles CORS and routes paths like `/api/auth/**`, `/api/rides/**`, `/api/bookings/**`, `/api/notifications/**`, `/ws/**`, and `/api/ai/**` to the right service.
3. **`yatrio-common`:** Holds only genuinely shared security & error classes (`JwtTokenService`, `JwtAuthenticationFilter`, `AuthUser`, `ApiException`, `GlobalExceptionHandler`) so we avoid duplicating them in 5 services.
4. **`user-service`:** Owns identity, password hashing (BCrypt), JWT creation, profiles, verification documents, and password reset tokens.
5. **`ride-service`:** Owns vehicles, rides, and regional availability. Enforces key domain rules:
   - Vehicle verification is **independent** from ride publishing (`not_submitted`, `pending_verification`, `verified`, `rejected`, `expired`); manual admin approval is NOT required to publish eligible rides.
   - Expired RC/insurance documents and paused regions block ride publishing with clear messages.
   - **Bikepool rides allow a maximum of 1 passenger seat.**
   - Seat reservation uses pessimistic row locking (`SELECT ... FOR UPDATE`) to stop overbooking under concurrent requests.
6. **`booking-service`:** Owns booking lifecycle (`PENDING → CONFIRMED / REJECTED / CANCELLED / COMPLETED`), payment verification records (Razorpay HMAC-SHA256), completed-ride-only reviews, and complaints.
7. **`communication-service`:** Owns notifications and ride-related chat messages, pushes live events over STOMP WebSocket (`/ws/chat`), and sends optional SMTP emails when configured.
8. **`ai-service`:** Stateless natural-language ride search. Uses a built-in rule parser when `GEMINI_API_KEY` is blank, or calls Gemini when configured, then fetches real active rides from `ride-service`.

## Layered Structure Inside Each Business Service

Every service follows the same interview-friendly Spring Boot layers:
- `controller/` — HTTP routing, validation (`@Valid`), calling services (zero business logic).
- `service/` — Business rules, ownership checks, `@Transactional` boundaries.
- `repository/` — Spring Data JPA interfaces.
- `entity/` — Database tables (`UUID` primary keys).
- `dto/` — Java `record` request/response contracts (entities are not leaked directly where DTOs apply).
- `security/` — Spring Security stateless JWT filter chain.
- `config/` — Feign interceptors, WebSocket config, dev-only seeders (`@Profile("dev")`).
