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

Everything else (e.g. the future `/api/admin/**`) is denied by Spring Security.

## Business & security rules
- The **price is always computed by the server** (daily rate × rental days, each started 24 h = 1 day); prices sent by the client are ignored.
- Only cars with availability `AVAILABLE` can be booked.
- A booking is rejected if it overlaps a **CONFIRMED** booking of the same car (row lock on the car prevents race conditions). Identical duplicate PENDING requests are rejected.
- Pickup ≥ 1 h from now, ≤ 365 days ahead, duration ≤ 60 days, return after pickup.
- Anti-abuse: per-IP rate limit (429 + `Retry-After`) and a hidden honeypot field.
- Public booking responses never include the ID/passport number; email and phone are masked. References (`CR-XXXXXXXX`) are random and unguessable.

## Assets
Vehicle photos come from Wikimedia Commons (CC BY / CC BY-SA / CC0); attribution in `frontend/public/cars/CREDITS.txt`.
Testimonials, ratings and company contact details are **sample content** — replace them before going live.
