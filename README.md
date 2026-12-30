# EventHub: Event Ticket Booking System

A full-stack ticket booking app built for the Incubyte TDD kata. Users register, browse and search upcoming events, book tickets and cancel bookings. Admins manage events and seats.

**Stack:** MongoDB (Atlas) · Express · React 19 (Vite) · Node.js · Tailwind CSS 4 · JWT auth · Jest + Supertest · Vitest + React Testing Library

![Events dashboard](docs/screenshots/events-dashboard.jpg)

## Features

**Backend (REST API)**

- Register / login with bcrypt-hashed passwords and JWT bearer tokens
- Role-based access: `user` and `admin` (admins are created by the seed script; public registration can never create an admin)
- Events: create, list upcoming, search (name, venue, category, date range, price range), update, delete, add seats
- Bookings: book N tickets, list my bookings, cancel a booking
- Business rules enforced server-side (see below), with clear JSON errors

**Frontend (SPA)**

- Login / register with inline validation
- Dashboard with hero, debounced search, category chips, venue / date / price filters, pagination, skeleton loaders
- **Book** button opens a ticket stepper with live total; disabled (with a reason) when the event is sold out or has started
- **My Bookings** with status filter and a **Cancel** button only where cancellation is still allowed
- Admin console: add / edit / delete events and add seats, with inline server validation (e.g. duplicate event code)
- Light and dark themes, toasts, responsive down to phones, accessible dialogs

|                                                        |                                                                    |
| ------------------------------------------------------ | ------------------------------------------------------------------ |
| ![Booking dialog](docs/screenshots/booking-dialog.jpg) | ![My bookings](docs/screenshots/my-bookings.jpg)                   |
| ![Admin panel](docs/screenshots/admin-panel.jpg)       | ![Duplicate event code](docs/screenshots/admin-duplicate-code.jpg) |

<img src="docs/screenshots/mobile-light.jpg" alt="Mobile, light theme" width="260" />

## Business rules and how they are enforced

| Rule              | Behaviour                                                                                                                                                      |
| ----------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Unique event code | Stored upper-case with a unique index. Create/update with an existing code returns `409` and a clear message. A unique-index race is also mapped to `409`. |
| Ticket count      | Must be an integer `>= 1` and `<= seatsAvailable`; otherwise `400` and seats are unchanged.                                                              |
| No past events    | Booking an event whose date/time has passed returns `400`. The check is inside the atomic seat update, so it cannot race.                                    |
| Booking record    | Stores user, event, tickets, `totalPrice` (price at booking time × tickets, rounded to cents), `bookedAt`, `status` (`confirmed` / `cancelled`).    |
| Cancellation      | Only the owner (even admins are refused), only before the event starts, never twice. Cancelling marks it `cancelled` and returns the tickets to the event.   |

**Concurrency:** seats are reserved with a single conditional `findOneAndUpdate` (`seatsAvailable >= n` and `dateTime > now`, then `$inc`), so parallel requests can never oversell. Cancellation first atomically flips `confirmed -> cancelled` and only then releases seats, so concurrent cancels release seats once. Both are covered by tests that fire parallel requests.

**Design decisions you may want to know about**

- Events can be created with a past date (so past-event rules are testable through the API), but they never appear in listings or search.
- Deleting an upcoming event that still has confirmed bookings is refused (`409`); cancel the bookings first.
- Error responses always look like `{ "error": { "message": "...", "details": { "field": "..." } } }`.

## API

All routes except `/api/auth/*` and `/api/health` require `Authorization: Bearer <token>`.

| Method | Path                          | Access | Notes                                                                           |
| ------ | ----------------------------- | ------ | ------------------------------------------------------------------------------- |
| POST   | `/api/auth/register`        | public | `{ name, email, password }`                                                   |
| POST   | `/api/auth/login`           | public | `{ email, password }` returns `{ token, user }`                             |
| POST | `/api/auth/google` | public | `{ credential }` (Google ID token), returns `{ token, user }` |
| GET    | `/api/events`               | user   | upcoming only, `?page=&limit=`                                                |
| GET    | `/api/events/search`        | user   | `q, venue, category, from, to, minPrice, maxPrice, page, limit`               |
| POST   | `/api/events`               | admin  | `{ eventCode, name, venue, category, dateTime, ticketPrice, seatsAvailable }` |
| PUT    | `/api/events/:id`           | admin  | partial update                                                                  |
| DELETE | `/api/events/:id`           | admin  |                                                                                 |
| POST   | `/api/events/:id/book`      | user   | `{ tickets }`                                                                 |
| POST   | `/api/events/:id/add-seats` | admin  | `{ seats }`                                                                   |
| GET    | `/api/bookings/me`          | user   | includes event details and a `cancellable` flag                               |
| GET | `/api/notifications` | user | latest 20 notifications and the unread count |
| POST | `/api/notifications/read` | user | mark all as read |
| GET | `/api/admin/analytics` | admin | booking and revenue summary; `days` = 7, 30 or 90, `tz` = IANA time zone |
| POST | `/api/events/:id/reserve` | user | `{ tickets }` (1 to 10): hold seats for 5 minutes |
| GET | `/api/reservations/me` | user | active holds and unread cancellation notices |
| POST | `/api/reservations/:id/confirm` | owner | turn a hold into a booking |
| DELETE | `/api/reservations/:id` | owner | release a hold |
| POST   | `/api/bookings/:id/cancel`  | owner  |                                                                                 |

## Project structure

```
server/   Express API  (routes -> controllers -> services -> repositories -> models)
client/   React SPA    (pages, components, context, api client)
docs/     screenshots and test reports
prompts/  AI chat history (see "My AI Usage")
```

Services hold the business rules and depend on repositories for data access (Dependency Inversion); controllers only translate HTTP.

## Running locally

**Prerequisites:** Node 20+ and a MongoDB database (a free [MongoDB Atlas](https://www.mongodb.com/atlas) cluster works).

### 1. Backend

```bash
cd server
npm install
cp .env.example .env        # then fill in MONGODB_URI and JWT_SECRET
npm run seed                # creates demo accounts and 10 sample events
npm run dev                 # API on http://localhost:5000
```

Seeded accounts:

| Role  | Email                   | Password        |
| ----- | ----------------------- | --------------- |
| Admin | `admin@eventhub.test` | `Admin@12345` |
| User  | `user@eventhub.test`  | `User@12345`  |

(Override the admin with `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD`.)

### 2. Frontend

```bash
cd client
npm install
npm run dev                 # http://localhost:5173 (proxies /api to :5000)
```

For a deployed API, set `VITE_API_URL` (e.g. `https://your-api.onrender.com/api`) before `npm run build`.

### Google sign-in (optional)

Create an OAuth client ID of type *Web application* in Google Cloud Console and add the frontend addresses as authorised JavaScript origins (for local use: `http://localhost` and `http://localhost:5173`). Set it as `GOOGLE_CLIENT_ID` in `server/.env` and `VITE_GOOGLE_CLIENT_ID` in `client/.env`. Without it the button is hidden.

If a Google sign-in matches an existing password account (Gmail or Workspace addresses only), the two are linked and the old password is removed, because registration does not verify email ownership.

### Live notifications

Users are told when an event is added or seats are added to one. New notifications are pushed over Socket.IO (authenticated with the same JWT) and stored for 30 days, so anything missed while offline is loaded on reconnect.

In production the API needs a host that keeps connections open (for example Azure App Service or Container Apps) with WebSockets enabled. Running more than one instance would also need the Socket.IO Redis adapter and session affinity.

### Admin analytics

Admins have an Analytics page with revenue, tickets sold, cancellation rate, revenue by day and category, top events and events running low on seats. Only confirmed bookings count as revenue, using the price saved at booking time.

### Rate limiting

| Route | Limit | Counted per |
|---|---|---|
| Log in | 10 failed attempts per 15 min | IP and email |
| Register | 5 per hour | IP |
| Google sign-in | 20 per 15 min | IP |
| Book and cancel | 20 per 10 min | user |
| Event search | 60 per minute | user |
| All of `/api` except health | 300 per 15 min | IP |

Limits are defined in `server/src/middleware/rateLimiters.js`. Set `REDIS_URL` to keep the counts in Redis (for example Azure Managed Redis); without it they are held in memory. If Redis is unreachable, requests are allowed through and the error is logged.

### Temporary ticket reservation

Booking in the app is two steps: **Reserve** holds the seats for 5 minutes, then **Confirm** books them at the price shown. Holds that are released or expire go back on sale. A user can have one active hold per event, of up to 10 tickets.

When an admin edits an event, the seat number covers every unsold seat, held ones included. Setting it below the number held needs a confirmation (`cancelHolds: true`), which cancels only as many holds as needed, newest first, and tells those users. Confirmed bookings are never cancelled.

## Tests

```bash
cd server && npm test                # 198 tests, no database needed (in-memory Mongo for tests only)
cd server && npm run test:coverage
cd client && npm test                # 90 tests
cd client && npm run test:coverage
```

Latest results are saved in [`docs/test-report/`](docs/test-report):

| Suite                     | Tests       | Statements | Branches | Lines |
| ------------------------- | ----------- | ---------- | -------- | ----- |
| Server (Jest + Supertest) | 198 passing | 94.7%      | 86.5%    | 96.4% |
| Client (Vitest + RTL)     | 90 passing  | 89.2%      | 85.6%    | 90.5% |

The application itself always runs against a real MongoDB; `mongodb-memory-server` is used only so tests are fast and isolated.

## Deployment (optional)

The whole app ships as one Docker image: the root [`Dockerfile`](Dockerfile) builds the React app, and the API serves it, so there is one address and no cross-origin setup.

```bash
docker build --build-arg VITE_GOOGLE_CLIENT_ID=<google client id> -t eventhub .
docker run -p 5000:5000 -e MONGODB_URI=... -e JWT_SECRET=... -e GOOGLE_CLIENT_ID=... -e REDIS_URL=... eventhub
```

`MONGODB_URI` and `JWT_SECRET` are required. Leave out `GOOGLE_CLIENT_ID` to run without Google sign-in, and `REDIS_URL` to keep rate limit counts in memory.

Live URL: _add here after deploying_

## Development process

The backend was built test-first: each feature starts with failing tests (Red), then the minimal implementation (Green), then cleanup (Refactor). The Git history reflects this order. The frontend tests were written alongside the components.

## My AI Usage

> This section must be completed by the author before submission. Facts below describe what actually happened; the reflection is yours to write.

**Tools used**

- Claude Code (Claude Sonnet 5.5) in the Claude desktop app

**How I used them**

- Gave the assessment PDF to the assistant and agreed the stack, scope and plan with it before any code was written (see `prompts/`).
- Had it write failing tests first, run them to confirm they failed, then implement the code and re-run (backend: auth, events, search, bookings, cancellation, concurrency, security).
- Had it generate the React/Tailwind frontend and its component tests, and used it to check the UI in a browser (booking, cancel, admin CRUD, duplicate code error, mobile layout) and fix a mobile navbar overflow and a CSS layering bug it found.
- Used it to draft this README and the seed data.
- Commits were made by me, with the AI listed as co-author on each.

**Reflection** _(write this yourself)_

- What did the AI speed up, and where did you have to correct or decide?
- What did you review, change or reject? Which parts could you explain without the assistant?
- What would you do differently next time?
