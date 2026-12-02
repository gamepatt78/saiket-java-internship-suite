package com.saiket.calculator;

/**
 * Thrown when an unsupported operator or mathematically invalid input is supplied.
 */
public class InvalidOperationException extends IllegalArgumentException {

    public InvalidOperationException(String message) {
        super(message);
    }
}
