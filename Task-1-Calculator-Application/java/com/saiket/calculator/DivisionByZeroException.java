package com.saiket.calculator;

/**
 * Thrown when an arithmetic operation attempts to divide or take modulo by zero.
 */
public class DivisionByZeroException extends ArithmeticException {

    public DivisionByZeroException(String message) {
        super(message);
    }
}
