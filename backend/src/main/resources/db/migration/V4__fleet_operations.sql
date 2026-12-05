-- =============================================================
-- Fleet operations: rental lifecycle with mileage, contracts,
-- payments, incidents, maintenance and staff notifications.
-- =============================================================

-- ---------------------------------------------------------------- bookings
-- New status IN_PROGRESS: the vehicle has been handed over to the customer.
ALTER TABLE bookings DROP CONSTRAINT ck_bookings_status;
ALTER TABLE bookings ADD CONSTRAINT ck_bookings_status
    CHECK (status IN ('PENDING', 'CONFIRMED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED'));

ALTER TABLE bookings
    ADD COLUMN actual_pickup_at TIMESTAMP,
    ADD COLUMN actual_return_at TIMESTAMP,
    ADD COLUMN start_mileage    INTEGER,
    ADD COLUMN end_mileage      INTEGER,
    -- Set once the "pickup tomorrow" reminder / the late-return alert has been sent.
    ADD COLUMN reminder_sent_at TIMESTAMPTZ,
    ADD COLUMN late_notified_at TIMESTAMPTZ,
    ADD CONSTRAINT ck_bookings_start_mileage CHECK (start_mileage IS NULL OR start_mileage >= 0),
    ADD CONSTRAINT ck_bookings_mileage_order
        CHECK (end_mileage IS NULL OR start_mileage IS NULL OR end_mileage >= start_mileage);

CREATE INDEX idx_bookings_pickup ON bookings (status, pickup_at);
CREATE INDEX idx_bookings_return ON bookings (status, return_at);

-- ---------------------------------------------------------------- cars
ALTER TABLE cars
    ADD COLUMN plate_number         VARCHAR(20),
    ADD COLUMN current_mileage      INTEGER NOT NULL DEFAULT 0,
    ADD COLUMN next_service_date    DATE,
    ADD COLUMN next_service_mileage INTEGER,
    -- Archived cars are hidden everywhere but keep their rental history.
    ADD COLUMN archived             BOOLEAN NOT NULL DEFAULT FALSE,
    ADD CONSTRAINT ck_cars_mileage CHECK (current_mileage >= 0);

CREATE UNIQUE INDEX uk_cars_plate_number ON cars (plate_number) WHERE plate_number IS NOT NULL;

-- ---------------------------------------------------------------- contracts
CREATE TABLE contracts (
    id              BIGSERIAL PRIMARY KEY,
    booking_id      BIGINT      NOT NULL REFERENCES bookings (id),
    contract_number VARCHAR(30) NOT NULL,
    start_mileage   INTEGER     NOT NULL,
    issued_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
    issued_by_id    BIGINT      NOT NULL REFERENCES admin_users (id),
    CONSTRAINT uk_contracts_booking UNIQUE (booking_id),
    CONSTRAINT uk_contracts_number  UNIQUE (contract_number)
);

-- ---------------------------------------------------------------- payments
CREATE TABLE payments (
    id             BIGSERIAL PRIMARY KEY,
    booking_id     BIGINT         NOT NULL REFERENCES bookings (id),
    kind           VARCHAR(20)    NOT NULL,
    method         VARCHAR(20)    NOT NULL,
    amount         NUMERIC(12, 2) NOT NULL,
    paid_at        TIMESTAMPTZ    NOT NULL DEFAULT now(),
    note           VARCHAR(255),
    recorded_by_id BIGINT         NOT NULL REFERENCES admin_users (id),
    CONSTRAINT ck_payments_amount CHECK (amount > 0),
    CONSTRAINT ck_payments_kind   CHECK (kind IN ('RENTAL', 'EXTRA', 'DEPOSIT', 'DEPOSIT_REFUND')),
    CONSTRAINT ck_payments_method CHECK (method IN ('CASH', 'CARD', 'TRANSFER', 'CHEQUE'))
);

CREATE INDEX idx_payments_booking ON payments (booking_id);
CREATE INDEX idx_payments_paid_at ON payments (paid_at);

-- ---------------------------------------------------------------- incidents & claims
CREATE TABLE incidents (
    id                  BIGSERIAL PRIMARY KEY,
    car_id              BIGINT         NOT NULL REFERENCES cars (id),
    booking_id          BIGINT REFERENCES bookings (id),
    type                VARCHAR(20)    NOT NULL,
    status              VARCHAR(20)    NOT NULL DEFAULT 'OPEN',
    title               VARCHAR(150)   NOT NULL,
    description         TEXT,
    cost                NUMERIC(12, 2),
    -- When true, the cost is billed to the customer on the booking invoice.
    charged_to_customer BOOLEAN        NOT NULL DEFAULT FALSE,
    resolution          TEXT,
    reported_at         TIMESTAMPTZ    NOT NULL DEFAULT now(),
    reported_by_id      BIGINT         NOT NULL REFERENCES admin_users (id),
    resolved_at         TIMESTAMPTZ,
    resolved_by_id      BIGINT REFERENCES admin_users (id),
    CONSTRAINT ck_incidents_type   CHECK (type IN ('DAMAGE', 'ACCIDENT', 'BREAKDOWN', 'COMPLAINT', 'OTHER')),
    CONSTRAINT ck_incidents_status CHECK (status IN ('OPEN', 'IN_PROGRESS', 'RESOLVED')),
    CONSTRAINT ck_incidents_cost   CHECK (cost IS NULL OR cost >= 0)
);

CREATE INDEX idx_incidents_car     ON incidents (car_id);
CREATE INDEX idx_incidents_booking ON incidents (booking_id);
CREATE INDEX idx_incidents_status  ON incidents (status);

-- ---------------------------------------------------------------- maintenance
CREATE TABLE maintenance_records (
    id             BIGSERIAL PRIMARY KEY,
    car_id         BIGINT         NOT NULL REFERENCES cars (id),
    type           VARCHAR(20)    NOT NULL,
    status         VARCHAR(20)    NOT NULL DEFAULT 'SCHEDULED',
    description    VARCHAR(255)   NOT NULL,
    scheduled_date DATE           NOT NULL,
    completed_date DATE,
    mileage        INTEGER,
    cost           NUMERIC(12, 2),
    garage         VARCHAR(120),
    created_by_id  BIGINT         NOT NULL REFERENCES admin_users (id),
    created_at     TIMESTAMPTZ    NOT NULL DEFAULT now(),
    updated_at     TIMESTAMPTZ    NOT NULL DEFAULT now(),
    CONSTRAINT ck_maintenance_type   CHECK (type IN ('SERVICE', 'REPAIR', 'TIRES', 'INSPECTION', 'CLEANING', 'OTHER')),
    CONSTRAINT ck_maintenance_status CHECK (status IN ('SCHEDULED', 'IN_PROGRESS', 'DONE', 'CANCELLED')),
    CONSTRAINT ck_maintenance_cost   CHECK (cost IS NULL OR cost >= 0),
    CONSTRAINT ck_maintenance_km     CHECK (mileage IS NULL OR mileage >= 0)
);

CREATE INDEX idx_maintenance_car    ON maintenance_records (car_id);
CREATE INDEX idx_maintenance_status ON maintenance_records (status, scheduled_date);

-- ---------------------------------------------------------------- notifications
CREATE TABLE notifications (
    id         BIGSERIAL PRIMARY KEY,
    type       VARCHAR(30)  NOT NULL,
    title      VARCHAR(150) NOT NULL,
    message    VARCHAR(500) NOT NULL,
    booking_id BIGINT REFERENCES bookings (id) ON DELETE CASCADE,
    car_id     BIGINT REFERENCES cars (id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ  NOT NULL DEFAULT now(),
    read_at    TIMESTAMPTZ
);

CREATE INDEX idx_notifications_created ON notifications (created_at DESC);
CREATE INDEX idx_notifications_unread  ON notifications (read_at) WHERE read_at IS NULL;
