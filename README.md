# Turf Booking Backend

REST API for a turf-booking platform that connects players looking for sports venues with turf owners who manage them. The backend supports turf discovery, hourly availability, booking and payment workflows, and role-specific dashboards.

## Live applications

- **Backend API:** [https://turf-booking-project-backend.vercel.app](https://turf-booking-project-backend.vercel.app)
- **Frontend:** [https://turf-booking-project-frontend.vercel.app](https://turf-booking-project-frontend.vercel.app)

The backend root responds with a welcome message. API routes are under `/api/v1`.

## Roles

| Role | Capabilities |
| --- | --- |
| **PLAYER** | Find turfs, check available hourly slots, book a turf, pay for a booking, and view personal bookings and spending analytics. |
| **OWNER** | Create and manage owned turfs, view bookings for those turfs, mark confirmed bookings as completed, and view business analytics. |
| **ADMIN** | View platform-wide analytics, list users, and activate or ban accounts. |

New credential-based accounts can register as PLAYER or OWNER. ADMIN accounts are not created through public registration.

## Features

- Credential-based registration and login, Google sign-in, JWT access and refresh tokens, and HTTP-only authentication cookies.
- Public turf listing and detail endpoints, with search, pagination, sorting, and hourly availability.
- Turf image uploads using Cloudinary.
- Owner-scoped turf management and booking views.
- Booking validation for opening hours, past time slots, and conflicting reservations.
- A 10-minute pending-booking window to give a player time to complete payment.
- SSLCommerz sandbox checkout and server-side validation of successful payment callbacks.
- Role-specific analytics for platform administrators, turf owners, and players.
- Request validation and centralized error handling.

## Tech stack

- **Runtime and language:** Node.js, TypeScript
- **API:** Express 5
- **Database and ORM:** PostgreSQL, Prisma ORM 7 with the PostgreSQL driver adapter
- **Validation and authentication:** Zod, JSON Web Tokens, bcryptjs, Google Auth Library
- **Integrations:** SSLCommerz, Cloudinary
- **Deployment:** Vercel

## Admin login

There are no default admin credentials or admin seed account in this repository. For security, an administrator must use an account provisioned with the `ADMIN` role; public registration does not allow choosing that role. Ask the project administrator for authorized credentials.

Credential login endpoint:

```http
POST /api/v1/auth/login
Content-Type: application/json

{
  "email": "your-admin-email",
  "password": "your-admin-password"
}
```

The backend sets HTTP-only access and refresh token cookies after successful login. Admin-only user-management endpoints are `GET /api/v1/auth/users` and `PATCH /api/v1/auth/users/:userId/status`.

## API overview

All routes below are prefixed with `/api/v1`.

| Area | Routes |
| --- | --- |
| Authentication | `/auth/register`, `/auth/login`, `/auth/google-login`, `/auth/refresh-token`, `/auth/me`, `/auth/logout` |
| Users (admin) | `/auth/users`, `/auth/users/:userId/status` |
| Turfs | `/turfs`, `/turfs/:id`, `/turfs/:id/slots`, `/turfs/my-turfs` |
| Bookings | `/bookings`, `/bookings/my-bookings`, `/bookings/owner-bookings`, `/bookings/:bookingId/complete` |
| Payments | `/payments/create`, `/payments/confirm` |
| Analytics | `/analytics/dashboard` |

Protected routes require an authenticated session and, where applicable, the correct role.

## Run locally

### Requirements

- Node.js and npm
- A PostgreSQL database
- Integration credentials for the services you want to use (Google sign-in, Cloudinary image uploads, or SSLCommerz payments)

### Setup

1. Install dependencies:

   ```bash
   npm install
   ```

2. Create a `.env` file in the project root. Add the values for your environment; do not commit real credentials.

   ```dotenv
   DATABASE_URL=
   CORS_URL=http://localhost:3000
   APP_URL=http://localhost:5000
   FRONTEND_URL=http://localhost:3000
   JWT_ACCESS_SECRET=
   JWT_REFRESH_SECRET=
   JWT_ACCESS_EXPIRES_IN=1d
   JWT_REFRESH_EXPIRES_IN=7d
   GOOGLE_CLIENT_ID=
   CLOUDINARY_CLOUD_NAME=
   CLOUDINARY_API_KEY=
   CLOUDINARY_API_SECRET=
   SSL_COMMERZ_STORE_ID=
   SSL_COMMERZ_STORE_PASSWORD=
   PAYMENT_RESULT_REDIRECT_BASE_URL=
   ```

   `DATABASE_URL` must point to PostgreSQL. Integration variables are needed for their corresponding features. SSLCommerz is currently called through its sandbox endpoints.

3. Generate the Prisma client and apply migrations:

   ```bash
   npx prisma generate --config prisma7.config.ts
   npx prisma migrate deploy --config prisma7.config.ts
   ```

4. Start the development server:

   ```bash
   npm run dev
   ```

   The local server listens on port `5000`. Check `http://localhost:5000/` for the backend welcome response.

To create a production build, run `npm run build`; to run the generated build, use `npm start`.

## Design decision

**Pending bookings temporarily hold their time slot for 10 minutes.** This gives a player a short window to finish checkout without leaving the slot open for indefinite unpaid reservations. Booking creation also relies on the database's overlap protection, so concurrent requests cannot reserve the same time range. Expired pending bookings are marked expired when availability is checked or another booking is created.
