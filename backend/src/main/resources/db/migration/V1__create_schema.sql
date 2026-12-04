-- =============================================================
-- Car Rental - Phase 1 schema
-- =============================================================

CREATE TABLE categories (
    id          BIGSERIAL PRIMARY KEY,
    name        VARCHAR(60)  NOT NULL,
    slug        VARCHAR(60)  NOT NULL,
    description VARCHAR(255),
    CONSTRAINT uk_categories_name UNIQUE (name),
    CONSTRAINT uk_categories_slug UNIQUE (slug)
);

CREATE TABLE brands (
    id      BIGSERIAL PRIMARY KEY,
    name    VARCHAR(60) NOT NULL,
    slug    VARCHAR(60) NOT NULL,
    country VARCHAR(60),
    CONSTRAINT uk_brands_name UNIQUE (name),
    CONSTRAINT uk_brands_slug UNIQUE (slug)
);

CREATE TABLE cars (
    id                BIGSERIAL PRIMARY KEY,
    brand_id          BIGINT        NOT NULL REFERENCES brands (id),
    category_id       BIGINT        NOT NULL REFERENCES categories (id),
    model             VARCHAR(80)   NOT NULL,
    trim_level        VARCHAR(80),
    manufacture_year  SMALLINT      NOT NULL,
    price_per_day     NUMERIC(10, 2) NOT NULL,
    seats             SMALLINT      NOT NULL,
    doors             SMALLINT      NOT NULL,
    transmission      VARCHAR(20)   NOT NULL,
    fuel_type         VARCHAR(20)   NOT NULL,
    engine            VARCHAR(40)   NOT NULL,
    horsepower        SMALLINT      NOT NULL,
    luggage_capacity  SMALLINT      NOT NULL,
    color             VARCHAR(40)   NOT NULL,
    air_conditioning  BOOLEAN       NOT NULL DEFAULT TRUE,
    availability      VARCHAR(20)   NOT NULL DEFAULT 'AVAILABLE',
    rating            NUMERIC(2, 1),
    review_count      INTEGER       NOT NULL DEFAULT 0,
    featured          BOOLEAN       NOT NULL DEFAULT FALSE,
    description       TEXT          NOT NULL,
    main_image_url    VARCHAR(255)  NOT NULL,
    deposit_amount    NUMERIC(10, 2) NOT NULL,
    min_driver_age    SMALLINT      NOT NULL DEFAULT 21,
    mileage_limit_km  INTEGER,
    created_at        TIMESTAMPTZ   NOT NULL DEFAULT now(),
    updated_at        TIMESTAMPTZ   NOT NULL DEFAULT now(),
    CONSTRAINT ck_cars_year         CHECK (manufacture_year BETWEEN 1990 AND 2100),
    CONSTRAINT ck_cars_price        CHECK (price_per_day > 0),
    CONSTRAINT ck_cars_seats        CHECK (seats BETWEEN 1 AND 20),
    CONSTRAINT ck_cars_doors        CHECK (doors BETWEEN 1 AND 6),
    CONSTRAINT ck_cars_transmission CHECK (transmission IN ('AUTOMATIC', 'MANUAL')),
    CONSTRAINT ck_cars_fuel         CHECK (fuel_type IN ('PETROL', 'DIESEL', 'HYBRID', 'ELECTRIC')),
    CONSTRAINT ck_cars_availability CHECK (availability IN ('AVAILABLE', 'UNAVAILABLE', 'MAINTENANCE')),
    CONSTRAINT ck_cars_rating       CHECK (rating IS NULL OR rating BETWEEN 0 AND 5),
    CONSTRAINT ck_cars_reviews      CHECK (review_count >= 0),
    CONSTRAINT ck_cars_deposit      CHECK (deposit_amount >= 0),
    CONSTRAINT ck_cars_driver_age   CHECK (min_driver_age BETWEEN 18 AND 99)
);

CREATE INDEX idx_cars_brand        ON cars (brand_id);
CREATE INDEX idx_cars_category     ON cars (category_id);
CREATE INDEX idx_cars_price        ON cars (price_per_day);
CREATE INDEX idx_cars_availability ON cars (availability);
CREATE INDEX idx_cars_featured     ON cars (featured) WHERE featured = TRUE;

CREATE TABLE car_images (
    car_id    BIGINT       NOT NULL REFERENCES cars (id) ON DELETE CASCADE,
    position  INTEGER      NOT NULL,
    image_url VARCHAR(255) NOT NULL,
    PRIMARY KEY (car_id, position)
);

CREATE TABLE car_features (
    car_id   BIGINT      NOT NULL REFERENCES cars (id) ON DELETE CASCADE,
    position INTEGER     NOT NULL,
    feature  VARCHAR(80) NOT NULL,
    PRIMARY KEY (car_id, position)
);

CREATE TABLE bookings (
    id                 BIGSERIAL PRIMARY KEY,
    reference          VARCHAR(20)    NOT NULL,
    car_id             BIGINT         NOT NULL REFERENCES cars (id),
    first_name         VARCHAR(60)    NOT NULL,
    last_name          VARCHAR(60)    NOT NULL,
    email              VARCHAR(120)   NOT NULL,
    phone              VARCHAR(30)    NOT NULL,
    id_document_number VARCHAR(30),
    pickup_at          TIMESTAMP      NOT NULL,
    return_at          TIMESTAMP      NOT NULL,
    pickup_location    VARCHAR(120)   NOT NULL,
    return_location    VARCHAR(120)   NOT NULL,
    rental_days        INTEGER        NOT NULL,
    daily_rate         NUMERIC(10, 2) NOT NULL,
    total_price        NUMERIC(12, 2) NOT NULL,
    status             VARCHAR(20)    NOT NULL DEFAULT 'PENDING',
    created_at         TIMESTAMPTZ    NOT NULL DEFAULT now(),
    updated_at         TIMESTAMPTZ    NOT NULL DEFAULT now(),
    CONSTRAINT uk_bookings_reference UNIQUE (reference),
    CONSTRAINT ck_bookings_dates     CHECK (return_at > pickup_at),
    CONSTRAINT ck_bookings_days      CHECK (rental_days >= 1),
    CONSTRAINT ck_bookings_rate      CHECK (daily_rate > 0),
    CONSTRAINT ck_bookings_total     CHECK (total_price > 0),
    CONSTRAINT ck_bookings_status    CHECK (status IN ('PENDING', 'CONFIRMED', 'CANCELLED', 'COMPLETED'))
);

-- Speeds up the overlap check (same car, active status, date range).
CREATE INDEX idx_bookings_car_period ON bookings (car_id, status, pickup_at, return_at);
CREATE INDEX idx_bookings_email      ON bookings (email);
CREATE INDEX idx_bookings_status     ON bookings (status);
