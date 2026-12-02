package com.saiket.temperature;

/**
 * Supported temperature scales with display labels and unit symbols.
 */
public enum TemperatureScale {
    CELSIUS("Celsius", "°C"),
    FAHRENHEIT("Fahrenheit", "°F"),
    KELVIN("Kelvin", "K");

    private final String label;
    private final String symbol;

    TemperatureScale(String label, String symbol) {
        this.label = label;
        this.symbol = symbol;
    }

    public String getLabel() {
        return label;
    }

    public String getSymbol() {
        return symbol;
    }

    public static TemperatureScale fromInput(String raw) {
        if (raw == null || raw.isBlank()) {
            throw new InvalidTemperatureException("Temperature scale cannot be empty.");
        }
        return switch (raw.trim().toUpperCase()) {
            case "C", "CELSIUS", "1" -> CELSIUS;
            case "F", "FAHRENHEIT", "2" -> FAHRENHEIT;
            case "K", "KELVIN", "3" -> KELVIN;
            default -> throw new InvalidTemperatureException("Unsupported temperature scale: " + raw);
        };
    }
}
