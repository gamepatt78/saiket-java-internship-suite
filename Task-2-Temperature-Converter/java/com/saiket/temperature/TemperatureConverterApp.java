package com.saiket.temperature;

import java.util.Scanner;

/**
 * Interactive CLI entry point for Task 2: Temperature Converter.
 */
public class TemperatureConverterApp {

    public static void main(String[] args) {
        TemperatureConverter converter = new TemperatureConverter();
        try (Scanner scanner = new Scanner(System.in)) {
            boolean running = true;
            while (running) {
                System.out.println("\n=== SaiKet Systems — Temperature Converter (Task 2) ===");
                System.out.println("1. Celsius to Fahrenheit");
                System.out.println("2. Fahrenheit to Celsius");
                System.out.println("3. Custom Scale Conversion (C / F / K)");
                System.out.println("0. Exit");
                System.out.print("Choose an option: ");

                String choice = scanner.nextLine().trim();
                try {
                    switch (choice) {
                        case "0" -> {
                            running = false;
                            System.out.println("Goodbye!");
                        }
                        case "1" -> runConversion(scanner, converter, TemperatureScale.CELSIUS, TemperatureScale.FAHRENHEIT);
                        case "2" -> runConversion(scanner, converter, TemperatureScale.FAHRENHEIT, TemperatureScale.CELSIUS);
                        case "3" -> {
                            System.out.print("Input scale (C, F, or K): ");
                            TemperatureScale from = TemperatureScale.fromInput(scanner.nextLine());
                            System.out.print("Output scale (C, F, or K): ");
                            TemperatureScale to = TemperatureScale.fromInput(scanner.nextLine());
                            runConversion(scanner, converter, from, to);
                        }
                        default -> System.out.println("Invalid option. Please select 0-3.");
                    }
                } catch (InvalidTemperatureException ex) {
                    System.out.println("Validation Error: " + ex.getMessage());
                } catch (NumberFormatException ex) {
                    System.out.println("Input Error: Please enter a valid number.");
                }
            }
        }
    }

    private static void runConversion(
            Scanner scanner,
            TemperatureConverter converter,
            TemperatureScale from,
            TemperatureScale to
    ) {
        System.out.printf("Enter temperature in %s (%s): ", from.getLabel(), from.getSymbol());
        double input = Double.parseDouble(scanner.nextLine().trim());
        double output = converter.convert(input, from, to);
        System.out.printf("Result: %.2f %s = %.2f %s%n", input, from.getSymbol(), output, to.getSymbol());
    }
}
