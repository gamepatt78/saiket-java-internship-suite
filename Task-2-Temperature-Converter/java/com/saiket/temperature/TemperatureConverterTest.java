package com.saiket.temperature;

/**
 * Self-contained unit test suite for TemperatureConverter.
 */
public class TemperatureConverterTest {

    public static void main(String[] args) {
        TemperatureConverter converter = new TemperatureConverter();

        assertClose(32.0, converter.celsiusToFahrenheit(0.0), "0C to F");
        assertClose(212.0, converter.celsiusToFahrenheit(100.0), "100C to F");
        assertClose(-40.0, converter.fahrenheitToCelsius(-40.0), "-40F to C");
        assertClose(273.15, converter.convert(0.0, TemperatureScale.CELSIUS, TemperatureScale.KELVIN), "0C to K");
        assertClose(373.15, converter.convert(212.0, TemperatureScale.FAHRENHEIT, TemperatureScale.KELVIN), "212F to K");

        try {
            converter.convert(-1.0, TemperatureScale.KELVIN, TemperatureScale.CELSIUS);
            throw new AssertionError("Expected InvalidTemperatureException below absolute zero");
        } catch (InvalidTemperatureException expected) {
            // Expected
        }

        System.out.println("All TemperatureConverterTest assertions passed.");
    }

    private static void assertClose(double expected, double actual, String label) {
        if (Math.abs(expected - actual) > 1e-6) {
            throw new AssertionError(label + " failed: expected " + expected + ", got " + actual);
        }
    }
}
