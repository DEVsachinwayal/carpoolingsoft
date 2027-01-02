# YATRIO Unified Single-Domain Architecture

YATRIO runs all portals (**Public**, **User / Driver**, and **Admin**) inside **one React application**, behind **one single domain**, talking to **one internal API Gateway**.

## Development (`http://localhost:5173/`)
- Only one frontend URL is used: **`http://localhost:5173/`**.
- `frontend/vite.config.js` proxies `/api/**` and `/ws/**` to `VITE_API_PROXY_TARGET` (default `http://localhost:8080`).
- `frontend/src/services/apiClient.js` defaults to same-origin relative URLs (`VITE_API_URL=`), so internal microservice ports (`8081`–`8085`) are never exposed in the browser.

## Integrated Routes (All Under One Origin)
| Route | Portal | Access |
| --- | --- | --- |
| `/` | Public Home | Public |
| `/find-ride` (alias `/search`) | Find Ride | Public |
| `/login`, `/register` | Auth | Public (auto-redirects by role if signed in) |
| `/offer-ride` (alias `/publish`) | Offer Ride | Authenticated |
| `/dashboard`, `/dashboard/bookings` | User/Driver Dashboard | Authenticated |
| `/dashboard/rides` | My Published Rides | Authenticated |
| `/dashboard/vehicles` | Vehicles & Documents | Authenticated |
| `/dashboard/verification` | Verification Status | Authenticated |
| `/admin` | Admin Overview | `ADMIN` role only |
| `/admin/users` | User Management | `ADMIN` role only |
| `/admin/vehicles` | Vehicle Records & Verification | `ADMIN` role only |
| `/admin/verification` | Document Verification | `ADMIN` role only |

## Production (`https://yatrio.com`)
- `docker-compose.yml` publishes **only** the `web` (Nginx) container on port `80` (or `443` with TLS).
- All backend microservices (`user-service`, `ride-service`, `booking-service`, `communication-service`, `ai-service`), `discovery-server`, `api-gateway`, and `postgres` use `expose:` only on the private Docker network.
- `nginx/nginx.conf` provides:
  - React Router SPA fallback (`try_files $uri $uri/ /index.html;`) so refreshing nested routes works directly.
  - Reverse proxy for `/api/` and `/ws/` (WebSocket upgrade) to `http://api-gateway:8080`.
- For HTTPS on `https://yatrio.com`, mount your TLS certificates at `/etc/letsencrypt/live/yatrio.com/` and switch the `web` volume in `docker-compose.yml` to [nginx/nginx.yatrio.com.https.conf](../nginx/nginx.yatrio.com.https.conf).
