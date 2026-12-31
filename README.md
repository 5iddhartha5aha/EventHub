# EventHub: Event Ticket Booking System

A full-stack ticket booking app built as a personal project. Users register, browse and search upcoming events, book tickets and cancel bookings. Admins manage events and seats.

**Stack**

- **App:** MongoDB (Atlas) · Express · React 19 (Vite) · Node.js · Tailwind CSS 4 · Redis (rate limiting) · Socket.IO (live notifications) · JWT and Google sign-in
- **DevOps:** Docker · Docker Hub · Azure Kubernetes Service (AKS) · Terraform · Azure DevOps Pipelines

![Events dashboard](docs/screenshots/events-dashboard.jpg)

## Features

**Backend**

- Register / login with bcrypt-hashed passwords and JWT bearer tokens
- Role-based access: `user` and `admin` (admins are created by the seed script; public registration can never create an admin)
- Events: create, list upcoming, search (name, venue, category, date range, price range), update, delete, add seats
- Bookings: book N tickets, list my bookings, cancel a booking
- Temporary seat reservation, live notifications, admin analytics, Google sign-in and rate limiting
- Business rules enforced server-side (see below), with clear JSON errors

**Frontend**

- Login / register with inline validation
- Dashboard with hero, debounced search, category chips, venue / date / price filters, pagination, skeleton loaders
- **Book** button opens a ticket stepper with live total; disabled (with a reason) when the event is sold out or has started
- **My Bookings** with status filter and a **Cancel** button only where cancellation is still allowed
- Admin console: add / edit / delete events and add seats, with inline server validation (e.g. duplicate event code)
- Light and dark themes, toasts, responsive down to phones, accessible dialogs

## Screenshots

| Booking: choose tickets                                | Seats held while you confirm                                          |
| ------------------------------------------------------ | --------------------------------------------------------------------- |
| ![Booking dialog](docs/screenshots/booking-dialog.jpg) | ![Seats held with a countdown](docs/screenshots/reservation-hold.jpg) |

| My bookings                                      | Live notifications                                        |
| ------------------------------------------------ | --------------------------------------------------------- |
| ![My bookings](docs/screenshots/my-bookings.jpg) | ![Notifications list](docs/screenshots/notifications.jpg) |

| Admin: manage events                             | Admin: duplicate event code                                              |
| ------------------------------------------------ | ------------------------------------------------------------------------ |
| ![Admin panel](docs/screenshots/admin-panel.jpg) | ![Duplicate event code error](docs/screenshots/admin-duplicate-code.jpg) |

| Admin: analytics                             | Mobile, light theme |
| -------------------------------------------- | ------------------- |
| ![Analytics](docs/screenshots/analytics.jpg) |                     |

## Business rules and how they are enforced

| Rule              | Behaviour                                                                                                                                                      |
| ----------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Unique event code | Stored upper-case with a unique index. Create/update with an existing code returns `409` and a clear message. A unique-index race is also mapped to `409`. |
| Ticket count      | Must be an integer `>= 1` and `<= seatsAvailable`; otherwise `400` and seats are unchanged.                                                              |
| No past events    | Booking an event whose date/time has passed returns `400`. The check is inside the atomic seat update, so it cannot race.                                    |
| Booking record    | Stores user, event, tickets, `totalPrice` (price at booking time × tickets, rounded to cents), `bookedAt`, `status` (`confirmed` / `cancelled`).    |
| Cancellation      | Only the owner (even admins are refused), only before the event starts, never twice. Cancelling marks it `cancelled` and returns the tickets to the event.   |

**Concurrency:** seats are reserved with a single conditional `findOneAndUpdate` (`seatsAvailable >= n` and `dateTime > now`, then `$inc`), so parallel requests can never oversell. Cancellation first atomically flips `confirmed -> cancelled` and only then releases seats, so concurrent cancels release seats once.

**Design decisions you may want to know about**

- Events can be created with a past date (so past-event rules are testable through the API), but they never appear in listings or search.
- Deleting an upcoming event that still has confirmed bookings is refused (`409`); cancel the bookings first.
- Error responses always look like `{ "error": { "message": "...", "details": { "field": "..." } } }`.

## API

| Method | Path                              | Access | Notes                                                                           |
| ------ | --------------------------------- | ------ | ------------------------------------------------------------------------------- |
| POST   | `/api/auth/register`            | public | `{ name, email, password }`                                                   |
| POST   | `/api/auth/login`               | public | `{ email, password }` returns `{ token, user }`                             |
| POST   | `/api/auth/google`              | public | `{ credential }` (Google ID token), returns `{ token, user }`               |
| GET    | `/api/events`                   | user   | upcoming only, `?page=&limit=`                                                |
| GET    | `/api/events/search`            | user   | `q, venue, category, from, to, minPrice, maxPrice, page, limit`               |
| POST   | `/api/events`                   | admin  | `{ eventCode, name, venue, category, dateTime, ticketPrice, seatsAvailable }` |
| PUT    | `/api/events/:id`               | admin  | partial update                                                                  |
| DELETE | `/api/events/:id`               | admin  |                                                                                 |
| POST   | `/api/events/:id/book`          | user   | `{ tickets }`                                                                 |
| POST   | `/api/events/:id/add-seats`     | admin  | `{ seats }`                                                                   |
| GET    | `/api/bookings/me`              | user   | includes event details and a `cancellable` flag                               |
| GET    | `/api/notifications`            | user   | latest 20 notifications and the unread count                                    |
| POST   | `/api/notifications/read`       | user   | mark all as read                                                                |
| GET    | `/api/admin/analytics`          | admin  | booking and revenue summary; `days` = 7, 30 or 90, `tz` = IANA time zone    |
| POST   | `/api/events/:id/reserve`       | user   | `{ tickets }` (1 to 10): hold seats for 5 minutes                             |
| GET    | `/api/reservations/me`          | user   | active holds and unread cancellation notices                                    |
| POST   | `/api/reservations/:id/confirm` | owner  | turn a hold into a booking                                                      |
| DELETE | `/api/reservations/:id`         | owner  | release a hold                                                                  |
| POST   | `/api/bookings/:id/cancel`      | owner  |                                                                                 |

## Project structure

```
server/          Express API  (routes -> controllers -> services -> repositories -> models)
client/          React SPA    (pages, components, context, api client)
kubernetes/      Terraform for the AKS cluster
deployment.yaml  Kubernetes Deployment and Service
Dockerfile       one image: the API serving the built React app
*-pipeline*.yml  Azure DevOps pipelines (infrastructure, and build and deploy)
docs/            screenshots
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

If the API is hosted on a different address from the frontend, set `VITE_API_URL` to it (ending in `/api`) before `npm run build`. The Docker image does not need this.

### Google sign-in (optional)

Create an OAuth client ID of type *Web application* in Google Cloud Console and add the frontend addresses as authorised JavaScript origins (for local use: `http://localhost` and `http://localhost:5173`). Set it as `GOOGLE_CLIENT_ID` in `server/.env` and `VITE_GOOGLE_CLIENT_ID` in `client/.env`. Without it the button is hidden.

If a Google sign-in matches an existing password account (Gmail or Workspace addresses only), the two are linked and the old password is removed, because registration does not verify email ownership.

### Live notifications

Users are told when an event is added or seats are added to one. New notifications are pushed over Socket.IO (authenticated with the same JWT) and stored for 30 days, so anything missed while offline is loaded on reconnect.

The app runs as a single replica. Running more than one would need the Socket.IO Redis adapter and session affinity.

### Admin analytics

Admins have an Analytics page with revenue, tickets sold, cancellation rate, revenue by day and category, top events and events running low on seats. Only confirmed bookings count as revenue, using the price saved at booking time.

### Rate limiting

| Route                         | Limit                         | Counted per  |
| ----------------------------- | ----------------------------- | ------------ |
| Log in                        | 10 failed attempts per 15 min | IP and email |
| Register                      | 5 per hour                    | IP           |
| Google sign-in                | 20 per 15 min                 | IP           |
| Book and cancel               | 20 per 10 min                 | user         |
| Event search                  | 60 per minute                 | user         |
| All of `/api` except health | 300 per 15 min                | IP           |

Limits are defined in `server/src/middleware/rateLimiters.js`. Set `REDIS_URL` to keep the counts in Redis (for example Azure Managed Redis); without it they are held in memory. If Redis is unreachable, requests are allowed through and the error is logged.

### Temporary ticket reservation

Booking in the app is two steps: **Reserve** holds the seats for 5 minutes, then **Confirm** books them at the price shown. Holds that are released or expire go back on sale. A user can have one active hold per event, of up to 10 tickets.

When an admin edits an event, the seat number covers every unsold seat, held ones included. Setting it below the number held needs a confirmation (`cancelHolds: true`), which cancels only as many holds as needed, newest first, and tells those users. Confirmed bookings are never cancelled.

## Deployment

The app runs on Azure Kubernetes Service (AKS) as one Docker image: the root [`Dockerfile`](Dockerfile) builds the React app and the API serves it, so there is one address and no cross-origin setup.

1. **Infrastructure:** `EventHub-azure-kubernetes-cluster-iaac-pipeline.yml` applies the Terraform in `kubernetes/` to create the cluster.
2. **Build and deploy:** `EventHub-azure-kubernetes-code-ci-cd-pipeline.yml` builds the image, pushes it to Docker Hub and applies [`deployment.yaml`](deployment.yaml).
3. **Secrets:** create them once on the cluster. They are never stored in the repository.

```bash
kubectl create secret generic eventhub-secrets --from-literal=MONGODB_URI='...' --from-literal=JWT_SECRET='...' --from-literal=GOOGLE_CLIENT_ID='...' --from-literal=REDIS_URL='...'
```

`MONGODB_URI` and `JWT_SECRET` are required. Without `GOOGLE_CLIENT_ID` Google sign-in is off, and without `REDIS_URL` rate limit counts are kept in memory.

To run the image locally:

```bash
docker build --build-arg VITE_GOOGLE_CLIENT_ID=<google client id> -t eventhub .
docker run -p 5000:5000 -e MONGODB_URI=... -e JWT_SECRET=... eventhub
```
