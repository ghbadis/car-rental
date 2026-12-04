package com.carrental.backend.service;

import com.carrental.backend.exception.TooManyRequestsException;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.util.HashSet;
import java.util.Set;

import static org.junit.jupiter.api.Assertions.assertDoesNotThrow;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

class BookingRulesTest {

    private static final LocalDateTime PICKUP = LocalDateTime.of(2030, 6, 1, 10, 0);

    @Test
    void rentalDaysCountsEachStartedDay() {
        assertEquals(1, BookingPricing.rentalDays(PICKUP, PICKUP.plusHours(3)));
        assertEquals(1, BookingPricing.rentalDays(PICKUP, PICKUP.plusHours(24)));
        assertEquals(2, BookingPricing.rentalDays(PICKUP, PICKUP.plusHours(24).plusMinutes(1)));
        assertEquals(7, BookingPricing.rentalDays(PICKUP, PICKUP.plusDays(7)));
    }

    @Test
    void rentalDaysRejectsInvertedPeriod() {
        assertThrows(IllegalArgumentException.class, () -> BookingPricing.rentalDays(PICKUP, PICKUP));
        assertThrows(IllegalArgumentException.class, () -> BookingPricing.rentalDays(PICKUP, PICKUP.minusHours(1)));
    }

    @Test
    void totalIsRateTimesDays() {
        assertEquals(new BigDecimal("375.00"), BookingPricing.total(new BigDecimal("75.00"), 5));
    }

    @Test
    void referencesAreWellFormedAndUnique() {
        BookingReferenceGenerator gen = new BookingReferenceGenerator();
        Set<String> seen = new HashSet<>();
        for (int i = 0; i < 1_000; i++) {
            String ref = gen.next();
            assertTrue(BookingReferenceGenerator.isWellFormed(ref), ref);
            assertTrue(seen.add(ref));
        }
        assertTrue(!BookingReferenceGenerator.isWellFormed("CR-1234"));
        assertTrue(!BookingReferenceGenerator.isWellFormed("' OR 1=1 --"));
    }

    @Test
    void rateLimiterBlocksAfterLimitAndResetsAfterWindow() {
        MutableClock clock = new MutableClock(Instant.parse("2030-01-01T00:00:00Z"));
        BookingRateLimiter limiter = new BookingRateLimiter(3, Duration.ofMinutes(10), clock);
        limiter.check("1.2.3.4");
        limiter.check("1.2.3.4");
        limiter.check("1.2.3.4");
        assertThrows(TooManyRequestsException.class, () -> limiter.check("1.2.3.4"));
        assertDoesNotThrow(() -> limiter.check("5.6.7.8"));

        clock.advance(Duration.ofMinutes(11));
        assertDoesNotThrow(() -> limiter.check("1.2.3.4"));
    }

    @Test
    void contactDetailsAreMasked() {
        assertEquals("jo***@example.com", BookingService.maskEmail("john.doe@example.com"));
        assertEquals("********567", BookingService.maskPhone("+216 12 345 567"));
    }

    private static final class MutableClock extends Clock {
        private Instant now;

        MutableClock(Instant start) {
            this.now = start;
        }

        void advance(Duration d) {
            now = now.plus(d);
        }

        @Override
        public ZoneOffset getZone() {
            return ZoneOffset.UTC;
        }

        @Override
        public Clock withZone(java.time.ZoneId zone) {
            return this;
        }

        @Override
        public Instant instant() {
            return now;
        }
    }
}
