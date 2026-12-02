package com.saiket.calculator;

/**
 * Self-contained unit test suite for Calculator.
 */
public class CalculatorTest {

    public static void main(String[] args) {
        Calculator calc = new Calculator();

        assertClose(15.0, calc.add(10, 5), "Addition");
        assertClose(5.0, calc.subtract(10, 5), "Subtraction");
        assertClose(50.0, calc.multiply(10, 5), "Multiplication");
        assertClose(2.5, calc.divide(5, 2), "Division");
        assertClose(1.0, calc.modulo(10, 3), "Modulo");
        assertClose(8.0, calc.power(2, 3), "Power");
        assertClose(4.0, calc.squareRoot(16), "Square root");

        try {
            calc.divide(10, 0);
            throw new AssertionError("Expected DivisionByZeroException for divide by zero");
        } catch (DivisionByZeroException expected) {
            // Expected
        }

        try {
            calc.squareRoot(-9);
            throw new AssertionError("Expected InvalidOperationException for negative sqrt");
        } catch (InvalidOperationException expected) {
            // Expected
        }

        try {
            calc.calculate(1, 2, "?");
            throw new AssertionError("Expected InvalidOperationException for unknown operator");
        } catch (InvalidOperationException expected) {
            // Expected
        }

        System.out.println("All CalculatorTest assertions passed.");
    }

    private static void assertClose(double expected, double actual, String label) {
        if (Math.abs(expected - actual) > 1e-9) {
            throw new AssertionError(label + " failed: expected " + expected + ", got " + actual);
        }
    }
}
