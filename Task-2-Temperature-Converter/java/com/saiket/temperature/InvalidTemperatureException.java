package com.saiket.temperature;

/**
 * Thrown when a temperature violates physical limits (below absolute zero) or uses an invalid scale.
 */
public class InvalidTemperatureException extends IllegalArgumentException {

    public InvalidTemperatureException(String message) {
        super(message);
    }
}
