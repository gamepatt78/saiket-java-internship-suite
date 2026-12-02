package com.saiket.temperature;

/**
 * Core temperature conversion engine for Task 2.
 * Supports Celsius, Fahrenheit, and Kelvin with absolute-zero validation.
 */
public class TemperatureConverter {

    private static final double ABSOLUTE_ZERO_CELSIUS = -273.15;

    public double convert(double value, TemperatureScale from, TemperatureScale to) {
        if (from == null || to == null) {
            throw new InvalidTemperatureException("Source and target scales are required.");
        }
        if (Double.isNaN(value) || Double.isInfinite(value)) {
            throw new InvalidTemperatureException("Temperature value must be finite.");
        }

        double celsius = toCelsius(value, from);
        if (celsius < ABSOLUTE_ZERO_CELSIUS - 1e-9) {
            throw new InvalidTemperatureException(
                    String.format("Temperature %.2f %s is below absolute zero.", value, from.getSymbol())
            );
        }
        return fromCelsius(celsius, to);
    }

    public double celsiusToFahrenheit(double celsius) {
        return convert(celsius, TemperatureScale.CELSIUS, TemperatureScale.FAHRENHEIT);
    }

    public double fahrenheitToCelsius(double fahrenheit) {
        return convert(fahrenheit, TemperatureScale.FAHRENHEIT, TemperatureScale.CELSIUS);
    }

    private double toCelsius(double value, TemperatureScale from) {
        return switch (from) {
            case CELSIUS -> value;
            case FAHRENHEIT -> (value - 32.0) * 5.0 / 9.0;
            case KELVIN -> value - 273.15;
        };
    }

    private double fromCelsius(double celsius, TemperatureScale to) {
        return switch (to) {
            case CELSIUS -> celsius;
            case FAHRENHEIT -> (celsius * 9.0 / 5.0) + 32.0;
            case KELVIN -> celsius + 273.15;
        };
    }
}
