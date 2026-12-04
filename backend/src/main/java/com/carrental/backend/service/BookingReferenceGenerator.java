package com.carrental.backend.service;

import org.springframework.stereotype.Component;

import java.security.SecureRandom;

/**
 * Generates unguessable booking references such as {@code CR-7K2M9QXA}.
 * 8 characters from a 31-symbol alphabet (no 0/O/1/I/L) ~ 8.5e11 combinations.
 */
@Component
public class BookingReferenceGenerator {

    private static final char[] ALPHABET = "23456789ABCDEFGHJKMNPQRSTUVWXYZ".toCharArray();
    private static final int LENGTH = 8;
    public static final String PREFIX = "CR-";

    private final SecureRandom random = new SecureRandom();

    public String next() {
        StringBuilder sb = new StringBuilder(PREFIX.length() + LENGTH).append(PREFIX);
        for (int i = 0; i < LENGTH; i++) {
            sb.append(ALPHABET[random.nextInt(ALPHABET.length)]);
        }
        return sb.toString();
    }

    public static boolean isWellFormed(String reference) {
        return reference != null && reference.matches("^CR-[2-9A-HJKMNP-Z]{8}$");
    }
}
