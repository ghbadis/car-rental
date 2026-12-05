package com.carrental.backend.entity;

/** RENTAL/EXTRA settle the invoice; DEPOSIT/DEPOSIT_REFUND track the security deposit. */
public enum PaymentKind {
    RENTAL,
    EXTRA,
    DEPOSIT,
    DEPOSIT_REFUND
}
