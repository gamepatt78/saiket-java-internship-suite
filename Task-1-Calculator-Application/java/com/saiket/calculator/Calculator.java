package com.saiket.calculator;

/**
 * Core arithmetic engine for Task 1: Calculator Application.
 * Provides pure, validated operations with explicit domain exceptions.
 */
public class Calculator {

    public double add(double a, double b) {
        return validateFinite(a + b);
    }

    public double subtract(double a, double b) {
        return validateFinite(a - b);
    }

    public double multiply(double a, double b) {
        return validateFinite(a * b);
    }

    public double divide(double a, double b) {
        if (b == 0.0) {
            throw new DivisionByZeroException("Cannot divide by zero.");
        }
        return validateFinite(a / b);
    }

    public double modulo(double a, double b) {
        if (b == 0.0) {
            throw new DivisionByZeroException("Cannot compute modulo by zero.");
        }
        return validateFinite(a % b);
    }

    public double power(double base, double exponent) {
        double result = Math.pow(base, exponent);
        if (Double.isNaN(result) || Double.isInfinite(result)) {
            throw new InvalidOperationException("Result is undefined or exceeds double precision.");
        }
        return result;
    }

    public double squareRoot(double value) {
        if (value < 0) {
            throw new InvalidOperationException("Cannot compute square root of a negative number.");
        }
        return Math.sqrt(value);
    }

    /**
     * Evaluates a binary operation specified by symbol or name.
     */
    public double calculate(double a, double b, String operator) {
        if (operator == null || operator.isBlank()) {
            throw new InvalidOperationException("Operator must not be empty.");
        }
        return switch (operator.trim().toLowerCase()) {
            case "+", "add" -> add(a, b);
            case "-", "sub", "subtract" -> subtract(a, b);
            case "*", "x", "mul", "multiply" -> multiply(a, b);
            case "/", "div", "divide" -> divide(a, b);
            case "%", "mod", "modulo" -> modulo(a, b);
            case "^", "pow", "power" -> power(a, b);
            default -> throw new InvalidOperationException("Unsupported operator: " + operator);
        };
    }

    private double validateFinite(double value) {
        if (Double.isNaN(value) || Double.isInfinite(value)) {
            throw new InvalidOperationException("Calculation overflowed or produced an invalid number.");
        }
        return value == -0.0 ? 0.0 : value;
    }
}
