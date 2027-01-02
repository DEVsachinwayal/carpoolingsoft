# YATRIO Security Overview

1. **Password Hashing:** `user-service` hashes every password with `BCryptPasswordEncoder`. Raw passwords are never stored or returned in API responses.
2. **Stateless JWT Authentication:**
   - Upon login/register, `user-service` issues an HMAC-SHA signed JWT (`sub` = user UUID, `email`, `role`).
   - All services share `JwtTokenService` and `JwtAuthenticationFilter` from `yatrio-common`, reading `JWT_SECRET` from environment variables.
   - Sessions are `STATELESS` (`SessionCreationPolicy.STATELESS`).
3. **Role-Based Access Control (RBAC):**
   - Admin endpoints (`/api/admin/**`) require `ROLE_ADMIN` both in `SecurityConfig` and via `@PreAuthorize("hasRole('ADMIN')")`.
   - Regular accounts receive `USER` on registration — nobody can self-register as `ADMIN`.
4. **Ownership Enforcement:**
   - Users can only edit/delete their own vehicles and rides.
   - Only the ride's driver can accept or reject booking requests.
   - Passengers can only cancel their own bookings.
   - Users can only mark their own notifications read and view ride chats they participate in.
   - Reviews are rejected unless the reviewer has a `COMPLETED` booking on that ride.
5. **Internal Endpoint Protection:**
   - `/api/rides/{id}/reserve` and `/api/rides/{id}/release` check `X-Internal-Service-Key` when `INTERNAL_SERVICE_KEY` is configured (set a strong random value in production).
6. **Manual Verification (No Fake KYC):**
   - Vehicles and documents never auto-verify (`not_submitted`, `pending_verification`, `verified`, `rejected`, `expired`).
   - Editing a vehicle's plate, type, seat count, or RC/insurance details resets `verificationStatus` and `approved = false` for fresh review.
   - Ride publishing eligibility is checked independently (ownership, capacity, bike = 1 passenger, unexpired RC/insurance, active region) without requiring manual approval of every ride.
   - Identity/licence/RC/insurance documents remain `pending_verification` until manually reviewed by an `ADMIN` (or marked `expired` when past expiry date).
7. **Payment Verification:**
   - Razorpay success sent from the browser is never trusted blindly. The backend recomputes `HMAC-SHA256(orderId + "|" + paymentId, RAZORPAY_KEY_SECRET)`.
8. **Secrets Handling:**
   - No real production secrets are hardcoded. Use `.env` (gitignored) from `.env.example`.
   - In production, override `JWT_SECRET` (32+ chars), `DB_PASSWORD`, `INTERNAL_SERVICE_KEY`, and disable `SPRING_PROFILES_ACTIVE=dev`.
