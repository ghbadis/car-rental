# CarRental — Phase 1

Public car rental website: browse vehicles, view details and submit a booking request **without an account**.

| Part      | Stack                                                                 | URL                    |
| --------- | --------------------------------------------------------------------- | ---------------------- |
| Frontend  | Next.js 16 (App Router, Cache Components), React 19, TypeScript, Tailwind CSS 4, shadcn/ui, Lucide, Framer Motion | http://localhost:3000 |
| Backend   | Java 21, Spring Boot 4.2, Spring Web MVC, Data JPA, Bean Validation, Security, Flyway | http://localhost:8080 |
| Database  | PostgreSQL — `car_rental_db`                                          | localhost:5432         |

## Running locally

### 1. Database
The database `car_rental_db` must exist. Tables and sample data are created automatically by Flyway
(`backend/src/main/resources/db/migration`) on the first backend start.

### 2. Backend (Java 21 required)

Credentials can be given either as environment variables, or once and for all in a git-ignored
`backend/.env` file (copy `backend/.env.example` to `backend/.env` and set `DB_PASSWORD`).

```powershell
cd backend
$env:DB_PASSWORD = "<your postgres password>"   # not needed if backend/.env exists
# optional: $env:DB_USERNAME = "postgres"; $env:DB_URL = "jdbc:postgresql://localhost:5432/car_rental_db"
# If the default `java` on PATH is not 21:
$env:JAVA_HOME = "$HOME\.jdks\ms-21.0.10"
.\mvnw.cmd spring-boot:run        # or: mvn spring-boot:run
```

| Variable                      | Default                                           | Purpose                               |
| ----------------------------- | ------------------------------------------------- | ------------------------------------- |
| `DB_URL`                      | `jdbc:postgresql://localhost:5432/car_rental_db`  | JDBC URL                              |
| `DB_USERNAME`                 | `postgres`                                        | DB user                               |
| `DB_PASSWORD`                 | — (required)                                      | DB password                           |
| `CORS_ALLOWED_ORIGINS`        | `http://localhost:3000`                           | Comma-separated allowed origins       |
| `BOOKING_RATE_LIMIT_MAX`      | `5`                                               | Booking submissions per IP per window |
| `BOOKING_RATE_LIMIT_WINDOW`   | `10m`                                             | Rate-limit window                     |
| `ADMIN_USERNAME`              | `admin`                                           | First administrator (created only when `admin_users` is empty) |
| `ADMIN_PASSWORD`              | —                                                 | Its password (plain or `{bcrypt}…`) |
| `ADMIN_JWT_SECRET`            | random at startup                                 | ≥ 32 chars, signs admin session tokens |
| `ADMIN_TOKEN_TTL`             | `8h`                                              | Admin session duration                |

Tests: `mvn test` (the Spring context test needs `DB_PASSWORD`).

### 3. Frontend

```powershell
cd frontend
npm install
npm run dev          # development
npm run build; npm start   # production
```

`frontend/.env.local` (see `.env.example`): `NEXT_PUBLIC_API_URL=http://localhost:8080`

## REST API

| Method | Endpoint                     | Description |
| ------ | ---------------------------- | ----------- |
| GET    | `/api/cars`                  | Paginated catalogue. Query: `search`, `category` (slug), `brand` (slug, repeatable), `transmission` (`AUTOMATIC`/`MANUAL`), `fuelType` (repeatable), `minPrice`, `maxPrice`, `availability`, `sort` (`POPULARITY`, `PRICE_ASC`, `PRICE_DESC`, `RATING`, `NEWEST`), `page` (0-based), `size` (≤ 48) |
| GET    | `/api/cars/featured`         | Up to 6 featured cars |
| GET    | `/api/cars/{id}`             | Car details, gallery, features, rental conditions |
| GET    | `/api/categories`            | Categories |
| GET    | `/api/brands`                | Brands |
| POST   | `/api/bookings`              | Create a booking request (status `PENDING`) |
| GET    | `/api/bookings/{reference}`  | Booking by reference (contact details masked) |

### Admin API (`Authorization: Bearer <token>`)

Public addition: `GET /api/cars/{id}/booked-periods` returns the upcoming periods already taken (no customer data);
the booking form shows them and warns before an overlapping request.

| Method | Endpoint | Description |
| ------ | -------- | ----------- |
| POST | `/api/admin/auth/login` | `{username, password}` → `{token, expiresAt, user}` (10 attempts / 15 min per IP) |
| GET / PUT | `/api/admin/auth/me`, `/api/admin/auth/password` | Current staff member; change own password (old tokens stop working) |
| GET / POST / PATCH | `/api/admin/users[/{id}]` | Staff accounts — **administrators only** |
| GET | `/api/admin/dashboard` | Counts by status, revenue, collected this month, fleet, on rental, late returns, open incidents, service due |
| GET | `/api/admin/bookings` | Query: `status`, `search`, `late=true`, `carId`, `page`, `size` |
| GET | `/api/admin/bookings/{id}[/history]` | Details; status changes with the staff member who made each one |
| PATCH | `/api/admin/bookings/{id}/status` | `{status}`: PENDING → CONFIRMED/CANCELLED, CONFIRMED → CANCELLED |
| POST | `/api/admin/bookings/{id}/pickup` | `{startMileage}` — hands the car over (→ IN_PROGRESS) and **generates the rental contract** |
| POST | `/api/admin/bookings/{id}/return` | `{endMileage}` — records the return (→ COMPLETED), distance and car odometer |
| GET | `/api/admin/bookings/{id}/billing` | Invoice totals (rental + incidents charged), payments, balance, deposit held |
| POST | `/api/admin/bookings/{id}/payments` | `{kind, method, amount, note}` |
| GET | `/api/admin/bookings/{id}/contract.pdf`, `/invoice.pdf` | PDF documents |
| GET / POST / PUT / PATCH / DELETE | `/api/admin/cars[/{id}]` | Vehicle CRUD (search also matches the plate). DELETE (admin only) archives a car that has history |
| POST / PUT / DELETE | `/api/admin/cars/{id}/photos` | Upload (multipart `files`, JPEG/PNG/WebP ≤ 8 MB), reorder `{images}`, delete `?url=` |
| GET | `/api/admin/cars/{id}/history` | Rentals (customer, dates, mileage, distance, staff), maintenance, incidents |
| GET | `/api/admin/contracts` | Contracts. Query: `search` |
| GET / DELETE | `/api/admin/payments[/{id}]` | Query: `kind`, `from`, `to`. DELETE is admin only |
| GET / POST / PATCH | `/api/admin/incidents[/{id}]` | Incidents & claims. Query: `status`, `type`, `carId` |
| GET / POST / PATCH | `/api/admin/maintenance[/{id}]` | Maintenance. IN_PROGRESS puts the car in maintenance; DONE / CANCELLED releases it |
| GET | `/api/admin/customers`, `/api/admin/customers/detail?email=` | Customers grouped by e-mail, with rental history |
| GET / POST | `/api/admin/notifications`, `/{id}/read`, `/read-all` | Back office notifications |
| GET | `/api/admin/reports` | Query: `from`, `to` (default: last 12 months) |

Everything else under `/api/admin/**` is denied by Spring Security.

## Admin back office

Staff accounts are stored in PostgreSQL (`admin_users`, migration `V3`). On the first start with an empty
table, an administrator is created from `ADMIN_USERNAME` / `ADMIN_PASSWORD` (set them in `backend/.env`);
after that, accounts are managed from the back office and those variables are ignored.
Fleet operations (contracts, payments, incidents, maintenance, notifications, mileage) come from migration `V4`.

Open **http://localhost:3000/admin/login**. Pages:

- **Dashboard** (`/admin`): reservations, revenue, available fleet, cars on rental, late returns, open incidents, service due.
- **Reservations** (`/admin/bookings`): filters by status and *Late returns*. On a reservation: confirm / cancel,
  **Hand over vehicle** (start mileage → contract PDF), **Record return** (end mileage → distance), payments,
  invoice PDF, incidents, and the history of who did what.
- **Cars** (`/admin/cars`): live status (available / reserved / on rental / maintenance / unavailable), mileage,
  price, featured; create and edit vehicles with photos (`/admin/cars/new`, `/admin/cars/{id}/edit`);
  full vehicle history (`/admin/cars/{id}`).
- **Customers**, **Contracts**, **Payments**, **Incidents**, **Maintenance**, **Reports** (charts and tables).
- **Staff** (`/admin/users`, administrators only) and **My account** (`/admin/account`).
- A **notification bell** shows new reservations, pickups due within 24 h, late returns and new incidents.
  If `MAIL_HOST` and `ADMIN_NOTIFY_EMAIL` are set, they are also sent by e-mail.

Roles: `EMPLOYEE` handles day-to-day operations; `ADMIN` can also manage staff, delete cars and delete payments.
Deactivating an account or changing its password signs it out immediately. Sessions expire after `ADMIN_TOKEN_TTL`.

## Business & security rules
- The **price is always computed by the server** (daily rate × rental days, each started 24 h = 1 day); prices sent by the client are ignored.
- Only cars with availability `AVAILABLE` (and not archived) can be booked.
- A booking is rejected if it overlaps a **pending, confirmed or ongoing** booking of the same car (row lock on the car prevents race conditions): once reserved, the period is no longer available to others.
- Pickup ≥ 1 h from now, ≤ 365 days ahead, duration ≤ 60 days, return after pickup.
- Anti-abuse: per-IP rate limit (429 + `Retry-After`) and a hidden honeypot field.
- Public booking responses never include the ID/passport number; email and phone are masked. References (`CR-XXXXXXXX`) are random and unguessable.

## Assets
Vehicle photos come from Wikimedia Commons (CC BY / CC BY-SA / CC0); attribution in `frontend/public/cars/CREDITS.txt`.
Testimonials, ratings and company contact details are **sample content** — replace them before going live.
