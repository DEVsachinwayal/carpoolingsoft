# YATRIO Database Design

YATRIO uses **PostgreSQL 16** with **PostGIS 3.4** on `yatrio_rides`, following a **service-owned database** approach. No service queries another service's database directly — cross-service data is exchanged over REST/OpenFeign using UUID references.

## 1. `yatrio_users` (`user-service`)

- **`users`**: `id (UUID PK)`, `name`, `email (UNIQUE)`, `phone`, `password_hash`, `role (USER|ADMIN)`, `gender`, `bio`, `city`, `country_code`, `avatar`, `verified (boolean)`, `rating`, `trips`, `created_at`, `updated_at`
- **`user_documents`**: `id (UUID PK)`, `user_id (UUID)`, `type` (licence/RC/insurance/ID), `number`, `status (pending|approved|rejected)`, `reason`, `updated_at`
- **`password_reset_tokens`**: `id (UUID PK)`, `user_id (UUID)`, `token (UNIQUE)`, `expires_at`, `used (boolean)`

## 2. `yatrio_rides` (`ride-service`, PostGIS enabled)

- **`vehicles`**: `id (UUID PK)`, `owner_id (UUID)`, `type (car|bike)`, `name`, `number_plate (UNIQUE)`, `seats`, `color`, `photo`, `approved (boolean, manual admin review)`, `created_at`, `updated_at`
- **`rides`**: `id (UUID PK)`, `driver_id (UUID)`, `vehicle_id (UUID)`, `kind (carpool|bikepool)`, `from_city`, `to_city`, `from_point`, `to_point`, `country_code`, `from_lat`, `from_lon`, `to_lat`, `to_lon`, `ride_date`, `ride_time`, `seats_total`, `seats_booked`, `price_per_seat (numeric)`, `distance_km`, `duration_mins`, `amenities`, `stops`, `note`, `status (ACTIVE|CANCELLED|COMPLETED)`, `version (@Version optimistic lock)`
- **`regions`**: `id (UUID PK)`, `city`, `state`, `country_code`, `active (boolean)`

## 3. `yatrio_bookings` (`booking-service`)

- **`bookings`**: `id (UUID PK)`, `ride_id (UUID)`, `passenger_id (UUID)`, `driver_id (UUID)`, `seats`, `total_fare (numeric)`, `status (PENDING|CONFIRMED|REJECTED|CANCELLED|COMPLETED)`, `note`, `created_at`
- **`payment_records`**: `id (UUID PK)`, `booking_id (UUID UNIQUE)`, `amount (numeric)`, `currency`, `provider_order_id`, `provider_payment_id`, `status (AWAITING_PROVIDER|PENDING|VERIFIED|FAILED)`
- **`reviews`**: `id (UUID PK)`, `ride_id (UUID)`, `driver_id (UUID)`, `author_id (UUID)`, `author_name`, `rating (1-5)`, `vehicle_rating (1-5)`, `comment`, `created_at`
- **`complaints`**: `id (UUID PK)`, `ride_id (UUID)`, `reporter_id (UUID)`, `against`, `subject`, `message`, `status (open|resolved)`, `created_at`

## 4. `yatrio_comms` (`communication-service`)

- **`notifications`**: `id (UUID PK)`, `user_id (UUID)`, `title`, `body`, `type (BOOKING|RIDE|MESSAGE|SYSTEM)`, `unread (boolean)`, `created_at`
  - Index: `idx_notifications_user_created (user_id, created_at)`
- **`chat_messages`**: `id (UUID PK)`, `ride_id (UUID)`, `sender_id (UUID)`, `recipient_id (UUID)`, `sender_name`, `content`, `created_at`
  - Index: `idx_chat_ride_created (ride_id, created_at)`

## Concurrency & Data Integrity Highlights
- `RideRepository.findByIdForUpdate(rideId)` uses **`PESSIMISTIC_WRITE`** inside `@Transactional` when reserving or releasing seats so two simultaneous approvals cannot overbook a vehicle.
- `Ride.version` adds optimistic locking protection on general updates.
- `BookingService.createBooking` blocks duplicate active requests (`PENDING`/`CONFIRMED`) for the same passenger and ride.
