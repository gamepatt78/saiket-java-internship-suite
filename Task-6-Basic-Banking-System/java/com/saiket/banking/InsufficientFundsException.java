package com.saiket.banking;

/**
 * Thrown when a withdrawal or transfer violates account balance or overdraft rules.
 */
public class InsufficientFundsException extends RuntimeException {

    public InsufficientFundsException(String message) {
        super(message);
    }
}
