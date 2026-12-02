package com.saiket.todo;

/**
 * Priority levels for organizing tasks.
 */
public enum TaskPriority {
    LOW,
    MEDIUM,
    HIGH;

    public static TaskPriority fromInput(String raw) {
        if (raw == null || raw.isBlank()) {
            return MEDIUM;
        }
        return switch (raw.trim().toUpperCase()) {
            case "1", "LOW", "L" -> LOW;
            case "2", "MEDIUM", "MED", "M" -> MEDIUM;
            case "3", "HIGH", "H" -> HIGH;
            default -> throw new IllegalArgumentException("Unsupported priority: " + raw);
        };
    }
}
