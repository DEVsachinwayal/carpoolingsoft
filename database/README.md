# YATRIO Database Initialization

YATRIO follows a **service-owned database** pattern on PostgreSQL 16 (with PostGIS 3.4 enabled on `yatrio_rides`):

| Database | Owning Service | Primary Tables |
| --- | --- | --- |
| `yatrio_users` | `user-service` | `users`, `user_documents`, `password_reset_tokens` |
| `yatrio_rides` | `ride-service` | `vehicles`, `rides`, `regions` (PostGIS enabled) |
| `yatrio_bookings` | `booking-service` | `bookings`, `payment_records`, `reviews`, `complaints` |
| `yatrio_comms` | `communication-service` | `notifications`, `chat_messages` |

`ai-service`, `discovery-server`, and `api-gateway` are stateless and do not own a database.

## Usage
- **With Docker Compose:** `init-databases.sql` is mounted into `/docker-entrypoint-initdb.d/` and runs automatically on first container startup.
- **Manually with psql:**
  ```bash
  psql -U postgres -f database/init-databases.sql
  ```

Tables are automatically created/updated by Hibernate (`DDL_AUTO=update`) during development. For full schema explanations and column details, see [docs/DATABASE_DESIGN.md](../docs/DATABASE_DESIGN.md).
