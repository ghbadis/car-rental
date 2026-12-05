-- =============================================================
-- Back-office staff accounts and booking status audit trail
-- =============================================================

CREATE TABLE admin_users (
    id                     BIGSERIAL PRIMARY KEY,
    username               VARCHAR(40)  NOT NULL,
    full_name              VARCHAR(100) NOT NULL,
    password_hash          VARCHAR(120) NOT NULL,
    role                   VARCHAR(20)  NOT NULL,
    active                 BOOLEAN      NOT NULL DEFAULT TRUE,
    -- Tokens issued before this instant are rejected (password change, deactivation).
    credentials_changed_at TIMESTAMPTZ  NOT NULL DEFAULT now(),
    last_login_at          TIMESTAMPTZ,
    created_by_id          BIGINT REFERENCES admin_users (id),
    created_at             TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at             TIMESTAMPTZ  NOT NULL DEFAULT now(),
    CONSTRAINT uk_admin_users_username UNIQUE (username),
    CONSTRAINT ck_admin_users_role     CHECK (role IN ('ADMIN', 'EMPLOYEE'))
);

-- Who performed the latest status change of each booking (denormalised for the list view).
ALTER TABLE bookings
    ADD COLUMN status_changed_by_id BIGINT REFERENCES admin_users (id),
    ADD COLUMN status_changed_at    TIMESTAMPTZ;

-- Full history: every status change with the staff member who made it.
CREATE TABLE booking_status_history (
    id            BIGSERIAL PRIMARY KEY,
    booking_id    BIGINT      NOT NULL REFERENCES bookings (id) ON DELETE CASCADE,
    from_status   VARCHAR(20) NOT NULL,
    to_status     VARCHAR(20) NOT NULL,
    changed_by_id BIGINT      NOT NULL REFERENCES admin_users (id),
    changed_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_booking_status_history_booking ON booking_status_history (booking_id, changed_at);
CREATE INDEX idx_booking_status_history_staff   ON booking_status_history (changed_by_id);
