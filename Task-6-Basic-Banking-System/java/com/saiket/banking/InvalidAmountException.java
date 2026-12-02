package com.saiket.banking;

/**
 * Thrown when a monetary amount is negative, zero, or invalid.
 */
public class InvalidAmountException extends IllegalArgumentException {

    public InvalidAmountException(String message) {
        super(message);
    }
}
