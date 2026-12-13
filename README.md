# EventHub — Event Ticket Booking System (Full-Stack TDD Kata)

A full-stack, production-quality Event Ticket Booking System built with **React, Vite, Tailwind CSS, Node.js, Express, PostgreSQL, and Prisma ORM**, following strict **Red → Green → Refactor** Test-Driven Development (TDD).

---

## Project Overview

EventHub enables attendees to discover upcoming live events, search and filter by category/date/price, reserve tickets with real-time seat availability, and manage or cancel their bookings before an event starts. Administrators can view platform metrics, manage events, and add seat capacity through protected role-based dashboards.

### Problem Statement
Online ticketing systems must prevent **overselling** when multiple users attempt to purchase the same limited seats simultaneously, preserve historical pricing even if event prices change later, enforce strict ownership rules on cancellations, and prevent regular users from accessing administrative operations.

### Project Objectives
- Provide real PostgreSQL persistence with Prisma ORM migrations and idempotent seeding.
- Guarantee zero overselling under concurrent booking attempts using database transactions and atomic conditional updates.
- Enforce JWT authentication, bcrypt password hashing, RBAC (`USER` / `ADMIN`), rate limiting, and input validation.
- Build a responsive, clean, accessible React SPA covering all user and admin workflows.
- Follow strict Red → Green → Refactor TDD with meaningful automated tests.

---

## Key Features
- **Authentication & Authorization:** Registration (always assigns `USER`), login, logout, JWT verification, bcrypt password hashing, rate limiting on auth endpoints, and `ADMIN`/`USER` RBAC.
- **Event Discovery & Management:** Admin CRUD with unique `eventCode` enforcement (including on updates), `add-seats` endpoint, upcoming-only default listing, search by name/venue/code, filtering by category/date range/min-max price, sorting, and pagination.
- **Transactional Ticket Booking:** Authenticated booking with integer validation (`>= 1`), past-event rejection, price snapshotting (`unitPrice`), PostgreSQL transaction with atomic conditional seat decrement (`availableSeats >= tickets`) to prevent overselling, and unique booking references (`EVT-XXXXXXXX`).
- **Booking History & Cancellation:** Tabs for Upcoming, Past, and Cancelled bookings; confirmation dialog; ownership check; pre-event check; duplicate cancellation prevention; transactional seat restoration.
- **Admin Dashboard:** Total events, total bookings, registered users, tickets sold, confirmed revenue, recent bookings table, and per-event occupancy progress bars.

---

## Technology Stack
- **Frontend:** React 18, Vite 6, JavaScript, HTML5, CSS3, Tailwind CSS, React Router DOM, Axios, Lucide React, Sonner, Vitest, React Testing Library.
- **Backend:** Node.js, Express 4, JavaScript, JWT (`jsonwebtoken`), `bcrypt`, `express-validator`, `helmet`, `cors`, `express-rate-limit`, `dotenv`.
- **Database:** PostgreSQL (Neon), Prisma ORM 5.
- **Testing & Tooling:** Jest 29, Supertest 7, Vitest 2, ESLint 9, Prettier 3, Git.

---

## Architecture & Folder Structure

```text
event-ticket-booking/
├── backend/
│   ├── prisma/
│   │   ├── migrations/
│   │   ├── schema.prisma
│   │   └── seed.js
│   ├── src/
│   │   ├── config/          # Environment configuration
│   │   ├── controllers/     # HTTP request/response handlers
│   │   ├── middleware/      # Auth, RBAC, validation, rate limiter, error handler
│   │   ├── prisma/          # Singleton Prisma client
│   │   ├── routes/          # Express route definitions
│   │   ├── services/        # Business logic & DB transactions
│   │   ├── utils/           # AppError helper
│   │   ├── validators/      # express-validator rules
│   │   ├── app.js
│   │   └── server.js
│   ├── tests/               # Jest + Supertest integration tests
│   ├── .env.example
│   ├── eslint.config.js
│   ├── jest.config.js
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── components/      # Navbar, Footer, EventCard, ConfirmDialog, ProtectedRoute
│   │   ├── context/         # AuthContext
│   │   ├── layouts/         # MainLayout
│   │   ├── pages/           # Landing, Auth, Events, Details, Confirmation, Bookings, Profile, Admin
│   │   ├── services/        # Axios API client with JWT interceptor
│   │   ├── tests/           # Vitest + React Testing Library tests
│   │   ├── utils/           # Formatters & category metadata
│   │   ├── App.jsx
│   │   ├── index.css
│   │   └── main.jsx
│   ├── .env.example
│   ├── eslint.config.js
│   ├── index.html
│   ├── tailwind.config.js
│   ├── vite.config.js
│   └── package.json
├── prompts/                 # AI prompt export folder
├── screenshots/             # Application screenshots folder
├── .gitignore
└── README.md
```

---

## Database Schema (PostgreSQL + Prisma)

- **`users` (`User`):** `id` (UUID PK), `name`, `email` (unique, indexed), `password_hash`, `role` (`USER` | `ADMIN`), `created_at`, `updated_at`.
- **`events` (`Event`):** `id` (UUID PK), `event_code` (unique), `name`, `description`, `venue`, `category` (`Concert` | `Conference` | `Sports` | `Theatre` | `Workshop` | `Technology` | `Other`), `event_date`, `event_time`, `ticket_price` (`Decimal(10,2)`), `total_seats`, `available_seats`, `image_url`, `created_at`, `updated_at`. Indexed on `(category, event_date)`, `event_date`, and `ticket_price`.
- **`bookings` (`Booking`):** `id` (UUID PK), `booking_ref` (unique), `user_id` (FK → `users.id`), `event_id` (FK → `events.id`, `ON DELETE RESTRICT`), `tickets`, `unit_price` (`Decimal(10,2)` snapshot), `total_price` (`Decimal(10,2)`), `status` (`CONFIRMED` | `CANCELLED`), `booked_at`, `cancelled_at`, `updated_at`. Indexed on `user_id`, `event_id`, and `status`.

---

## API Endpoint Documentation

### Health
| Method | Endpoint | Access | Description |
|--------|----------|--------|-------------|
| GET | `/api/health` | Public | Server health check |

### Authentication (`/api/auth`)
| Method | Endpoint | Access | Description |
|--------|----------|--------|-------------|
| POST | `/api/auth/register` | Public | Register a new `USER` account |
| POST | `/api/auth/login` | Public | Login and receive JWT |
| GET | `/api/auth/me` | Auth | Get current authenticated user |
| POST | `/api/auth/logout` | Auth | Logout acknowledgment |

### Events (`/api/events`)
| Method | Endpoint | Access | Description |
|--------|----------|--------|-------------|
| GET | `/api/events` | Public | List upcoming events (supports `page`, `limit`, `sort`, `includePast`) |
| GET | `/api/events/search` | Public | Search/filter by `q`, `venue`, `category`, `startDate`, `endDate`, `minPrice`, `maxPrice`, `sort`, `page`, `limit` |
| GET | `/api/events/:id` | Public | Get event details |
| POST | `/api/events` | Admin | Create an event |
| PUT | `/api/events/:id` | Admin | Update an event |
| DELETE | `/api/events/:id` | Admin | Delete an event (blocked if bookings exist) |
| POST | `/api/events/:id/add-seats` | Admin | Increment `totalSeats` and `availableSeats` |
| POST | `/api/events/:id/book` | Auth | Transactionally book `{ "tickets": number }` |

### Bookings (`/api/bookings`)
| Method | Endpoint | Access | Description |
|--------|----------|--------|-------------|
| GET | `/api/bookings/me` | Auth | Get logged-in user's booking history |
| POST | `/api/bookings/:id/cancel` | Auth (Owner) | Cancel booking before event start & restore seats |

### Admin (`/api/admin`)
| Method | Endpoint | Access | Description |
|--------|----------|--------|-------------|
| GET | `/api/admin/stats` | Admin | Platform KPI summary, recent bookings, and event occupancy stats |

---

## Installation & Setup

### Prerequisites
- Node.js `v18+` (verified with `v22.13.1`)
- PostgreSQL database (local PostgreSQL, Neon, or Supabase)

### 1. Backend Setup
```bash
cd backend
npm install
cp .env.example .env
```
Edit `backend/.env` with your PostgreSQL `DATABASE_URL` (and optionally `TEST_DATABASE_URL` using `&schema=test` to isolate Jest integration tests from development data), plus a strong `JWT_SECRET` and admin seed credentials.

### 2. Database Migration & Seed
```bash
npx prisma migrate dev --name init
npx prisma db seed
```
If using a separate `?schema=test` schema for Jest tests, apply migrations to it as well:
```bash
# PowerShell example:
$env:DATABASE_URL="<TEST_DATABASE_URL>"
npx prisma migrate deploy
```

Default seeded admin account (configured via `backend/.env`):
- Email: `admin@eventhub.local`
- Password: `Admin@12345`

### 3. Frontend Setup
```bash
cd frontend
npm install
cp .env.example .env
```

### 4. Running the Application
Start both servers in separate terminals:
```bash
# Terminal 1 (Backend on http://localhost:5000)
cd backend
npm run dev

# Terminal 2 (Frontend on http://localhost:5173)
cd frontend
npm run dev
```

---

## Running Tests & Linting

### Backend Tests (Jest + Supertest against real PostgreSQL)
```bash
cd backend
npm test
npm run lint
```

### Frontend Tests (Vitest + React Testing Library)
```bash
cd frontend
npm test
npm run lint
npm run build
```

---

## Actual Test Report

### Backend (`npm test` — Neon PostgreSQL `test` schema)
- **Date:** 2026-12-13
- **Suites:** `3 passed, 3 total`
- **Tests:** `32 passed, 32 total`
  - `tests/auth.test.js`: 10/10 passed (registration, role injection protection, duplicate email, email/password validation, login, invalid password, missing/invalid JWT, RBAC 403)
  - `tests/events.test.js`: 11/11 passed (admin create, duplicate event code, 403 for USER, upcoming-only listing, search by name, category filter, date range filter, price filter, update + duplicate code on update, add seats, delete)
  - `tests/bookings.test.js`: 11/11 passed (unauthenticated 401, single/multiple booking, totalPrice accuracy, invalid quantities 0/-2/1.5, insufficient seats, past event rejection, **concurrent booking overselling prevention**, cancellation + seat restoration + history, cross-user 403, duplicate cancel 409, past event cancel 400)
- **Duration:** `29.318 s`
- **ESLint:** `0 errors, 0 warnings`

### Frontend (`npm test` — Vitest + React Testing Library)
- **Date:** 2026-12-13
- **Suites:** `1 passed, 1 total`
- **Tests:** `6 passed, 6 total`
  - Registration form validation & password visibility toggle
  - Login form validation
  - Event listing, search, and category filter requests
  - Ticket quantity selection, live total price calculation, and booking API call
  - Booking history display & cancellation confirmation dialog
  - Admin-only UI access (`ProtectedRoute` redirects regular `USER` away from `/admin`)
- **Production Build (`vite build`):** Succeeded (`dist/index.html`, `dist/assets/index-*.css`, `dist/assets/index-*.js`)
- **ESLint:** `0 errors, 0 warnings`

### Live Integrated API & Proxy Verification
Verified against running Vite dev server (`http://localhost:5173`) proxying to Express (`http://localhost:5000`) connected to Neon PostgreSQL:
- `GET /api/health` → `200 OK`, `X-Content-Type-Options: nosniff` (Helmet active)
- `GET /api/events` → returned `6` seeded upcoming events
- `POST /api/auth/login` (admin) → returned JWT and `role: ADMIN`
- `GET /api/admin/stats` → returned `totalEvents: 6, totalUsers: 1`

---

## Screenshots
See [`screenshots/README.md`](screenshots/README.md). Automated browser screenshot capture was not possible in this environment because Chrome remote debugging (`DevToolsActivePort`) was unavailable; capture screenshots manually from `http://localhost:5173` and place them in `screenshots/`.

---

## My AI Usage
- **AI Tools Used:** Antigravity AI coding assistant (Google Deepmind).
- **How AI Was Used:**
  - Designing the layered monorepo architecture and Prisma PostgreSQL schema.
  - Generating RED-phase Jest/Supertest integration tests before implementing each backend module.
  - Implementing Express routes, validators, middleware, services, and React/Tailwind pages.
  - Diagnosing and resolving a real PostgreSQL connection-pooler issue where un-schema-qualified raw SQL (`SELECT ... FROM events`) queried the wrong schema under Neon PgBouncer `?schema=test`. Replacing it with Prisma's schema-qualified atomic conditional `updateMany` inside `prisma.$transaction` resolved the issue cleanly and made all 32 tests pass.
  - Fixing ESLint globals and ambiguous React Testing Library selectors.
- **Review & Verification:** Every backend module was verified against real Neon PostgreSQL tests (including a concurrent booking oversell test with `Promise.all`), ESLint was run with zero errors on both packages, and `vite build` was verified.
- **Reflection:** AI significantly accelerated boilerplate setup, structured test writing, and UI styling. Its main limitation was initially writing raw SQL (`FOR UPDATE`) without schema qualification for a PgBouncer-pooled `?schema=test` environment — caught immediately by running real integration tests against PostgreSQL instead of mocks.

---

## Live Deployment
- **Frontend (Vercel):** https://event-ticket-booking-teal-delta.vercel.app
- **Backend API (Render):** https://event-ticket-booking-fpe6.onrender.com
- **Health Check:** https://event-ticket-booking-fpe6.onrender.com/api/health
- **Database:** Neon PostgreSQL

---

## Deployment Readiness

| Layer | Platform | Configuration |
|-------|----------|---------------|
| Database | Neon PostgreSQL (Live) | `DATABASE_URL` |
| Backend | Render (Live) | Root: `backend`, Build: `npm install --include=dev && npx prisma generate && npx prisma migrate deploy`, Start: `npm start`. Env: `DATABASE_URL`, `JWT_SECRET`, `JWT_EXPIRES_IN`, `FRONTEND_URL`, `NODE_ENV=production` |
| Frontend | Vercel (Live) | Root: `frontend`, Build: `npm run build`, Output: `dist`. Env: `VITE_API_URL=https://event-ticket-booking-fpe6.onrender.com/api` |

---

## Known Limitations & Future Enhancements
- Automated browser screenshots were not captured due to missing Chrome remote debugging on the host machine.
- The `prompts/` folder requires exporting your original chat session transcript directly from the tool UI.
- Future enhancements: real payment gateway integration (Stripe), email ticket delivery with QR codes, seat-map selection, refresh token rotation, and Playwright E2E tests in CI.
