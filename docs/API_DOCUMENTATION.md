# YATRIO API Documentation

All frontend requests go through the **API Gateway** at `http://localhost:8080`. Protected endpoints require `Authorization: Bearer <jwt>`.

Each service also exposes interactive Swagger UI directly:
- `user-service`: `http://localhost:8081/swagger-ui.html`
- `ride-service`: `http://localhost:8082/swagger-ui.html`
- `booking-service`: `http://localhost:8083/swagger-ui.html`
- `communication-service`: `http://localhost:8084/swagger-ui.html`
- `ai-service`: `http://localhost:8085/swagger-ui.html`

## `user-service`
| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| POST | `/api/auth/register` | Public | Register a new unified user/driver account, returns `{ token, user }` |
| POST | `/api/auth/login` | Public | Authenticate with email/password, returns `{ token, user }` |
| POST | `/api/auth/logout` | JWT | Stateless logout acknowledgement |
| GET | `/api/auth/me` | JWT | Return current authenticated user profile |
| POST | `/api/auth/forgot-password` | Public | Create password reset token without revealing account existence |
| POST | `/api/auth/reset-password` | Public | Reset password using valid, unexpired reset token |
| POST | `/api/auth/change-password` | JWT | Change password after verifying current password |
| GET | `/api/users/{id}` | Public | View public profile |
| PUT | `/api/users/me` | JWT | Update own profile |
| GET/POST | `/api/documents/me`, `/api/documents` | JWT | List or submit licence/RC/insurance verification documents |
| GET/PATCH | `/api/admin/users`, `/api/admin/users/{id}/verify` | ADMIN | Manage & manually verify users |
| GET/PATCH | `/api/admin/documents`, `/api/admin/documents/{id}` | ADMIN | Manually approve or reject submitted documents |

## `ride-service`
| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| GET | `/api/vehicles/me` | JWT | List current user's vehicles |
| GET | `/api/vehicles/driver/{driverId}` | Public | List approved vehicles for a driver |
| POST | `/api/vehicles` | JWT | Register a car or bike (bike must have `seats: 1`; optional RC/insurance & expiry; never auto-verified) |
| PUT | `/api/vehicles/{id}` | JWT | Edit own vehicle (resets verification if plate/type/seats/documents change) |
| DELETE | `/api/vehicles/{id}` | JWT | Delete own vehicle if it has no active rides |
| GET | `/api/rides` | Public | Search rides (`from`, `to`, `date`, `kind`, `countryCode`, `maxPrice`, `minSeats`, `sort`) |
| GET | `/api/rides/{id}` | Public | Get ride details |
| GET | `/api/rides/mine` | JWT | List rides published by current user |
| POST | `/api/rides` | JWT | Publish eligible ride (manual approval not required; enforces unexpired RC/insurance, active region, bike max 1 passenger) |
| PUT | `/api/rides/{id}` | JWT | Edit own ride |
| POST | `/api/rides/{id}/cancel` | JWT | Cancel own ride |
| POST | `/api/rides/{id}/complete` | JWT | Complete own ride |
| POST | `/api/rides/{id}/reserve`, `/release` | Internal | Row-locked seat reservation/release (called by `booking-service`) |
| GET | `/api/regions` | Public | List supported regions |
| GET/PATCH | `/api/admin/vehicles/**`, `/api/admin/rides/**`, `/api/admin/regions/**` | ADMIN | Independent vehicle verification (`/verification`, `/approval`), ride moderation & regions |

## `booking-service`
| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| POST | `/api/bookings` | JWT | Request seats on a ride (creates `PENDING` booking) |
| GET | `/api/bookings/me` | JWT | Passenger booking history |
| GET | `/api/bookings/driver` | JWT | Incoming requests for driver's rides |
| POST | `/api/bookings/{id}/accept` | JWT | Driver accepts `PENDING` request (reserves seats atomically) |
| POST | `/api/bookings/{id}/reject` | JWT | Driver rejects request (releases seats if previously confirmed) |
| POST | `/api/bookings/{id}/cancel` | JWT | Passenger cancels booking (releases seats if confirmed) |
| POST | `/api/bookings/ride/{rideId}/complete` | JWT | Marks confirmed bookings as `COMPLETED` |
| POST | `/api/payments/{bookingId}` | JWT | Creates payment record (`AWAITING_PROVIDER` if Razorpay key unset) |
| POST | `/api/payments/verify` | JWT | Verifies Razorpay HMAC-SHA256 signature on the backend |
| POST | `/api/reviews` | JWT | Submit driver & vehicle review (only after `COMPLETED` ride) |
| GET | `/api/reviews/driver/{driverId}`, `/mine` | Public / JWT | View driver or authored reviews |
| POST | `/api/complaints` | JWT | Report a user or ride issue |
| GET/PATCH | `/api/admin/bookings`, `/api/admin/complaints/**`, `/api/admin/stats` | ADMIN | Admin oversight |

## `communication-service`
| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| GET | `/api/notifications/me` | JWT | User notifications (newest first) |
| POST | `/api/notifications` | JWT | Create notification (+ push WebSocket + optional SMTP email) |
| PATCH | `/api/notifications/{id}/read` | JWT | Mark single notification read |
| POST | `/api/notifications/mark-all-read` | JWT | Mark all notifications read |
| GET | `/api/messages/ride/{rideId}` | JWT | Messages for a ride involving the current user |
| GET | `/api/messages/conversations` | JWT | Grouped conversation summaries |
| POST | `/api/messages` | JWT | Send message and broadcast to `/topic/rides/{rideId}` |
| STOMP | `/ws/chat` → `/app/chat.send` | WS | Real-time ride message publishing |

## `ai-service`
| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| GET | `/api/ai/status` | Public | Shows whether `GEMINI_API_KEY` is configured (`gemini` vs `local_parser`) |
| POST | `/api/ai/search`, `/api/ai/chat` | Public | Extracts `{ from, to, date, kind, maxPrice }` and queries `RIDE-SERVICE` |

Example request:
```json
POST /api/ai/search
{
  "query": "Find a car ride from Pune to Mumbai tomorrow under Rs. 500",
  "countryCode": "IN"
}
```
