# YATRIO Inter-Service Communication

Services communicate cleanly using **Eureka Discovery**, **OpenFeign** (synchronous REST), and **STOMP WebSocket** (real-time push).

## 1. Synchronous REST via OpenFeign

### `booking-service` → `ride-service` (`RideClient`)
- `GET /api/rides/{id}` — verifies ride status, date, driver ownership, vehicle type (`bikepool` vs `carpool`), and seat count before creating a booking.
- `POST /api/rides/{id}/reserve` — called when the driver accepts a `PENDING` booking. `ride-service` acquires a `PESSIMISTIC_WRITE` row lock so overbooking cannot happen even when two requests arrive together.
- `POST /api/rides/{id}/release` — called when a `CONFIRMED` booking is cancelled by the passenger or rejected by the driver.
- **Internal key header:** `FeignConfig` attaches `X-Internal-Service-Key` whenever `INTERNAL_SERVICE_KEY` is set.

### `ai-service` → `ride-service` (`RideSearchClient`)
- `GET /api/rides?from=...&to=...&date=...&kind=...&countryCode=...&maxPrice=...` — turns natural language search queries into real database-backed ride results.

## 2. Asynchronous / Real-Time WebSocket (`communication-service`)
- STOMP endpoint: `/ws/chat` (with SockJS fallback), proxied through API Gateway `/ws/**`.
- Client sends chat payload to `/app/chat.send`.
- Service saves the message to PostgreSQL (`chat_messages`) and broadcasts it to `/topic/rides/{rideId}`.
- New notifications broadcast to `/topic/notifications/{userId}`.

## 3. External Integrations (Graceful Credential Checks)
- **Gemini API (`ai-service`):** Called via Java 21 `HttpClient` only when `GEMINI_API_KEY` is provided. Otherwise `ai-service` explicitly returns `aiConfigured: false` and `mode: "local_parser"`.
- **Razorpay Test Mode (`booking-service`):** Uses HMAC-SHA256 verification on the backend with `RAZORPAY_KEY_SECRET`. Without the secret, payment records stay `AWAITING_PROVIDER` and verification refuses to fake success.
- **SMTP Email (`communication-service`):** Uses `JavaMailSender` only when `SMTP_HOST` is set; otherwise logs that delivery was skipped.
