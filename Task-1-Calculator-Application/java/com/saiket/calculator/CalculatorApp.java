package com.saiket.calculator;

import java.util.ArrayList;
import java.util.List;
import java.util.Scanner;

/**
 * Interactive CLI entry point for Task 1: Calculator Application.
 */
public class CalculatorApp {

    private static final String MENU = """
            
            ========================================
               SaiKet Systems — Calculator (Task 1)
            ========================================
            1. Addition (+)
            2. Subtraction (-)
            3. Multiplication (*)
            4. Division (/)
            5. Modulo (%)
            6. Power (^)
            7. Square Root (sqrt)
            8. View History
            0. Exit
            """;

    public static void main(String[] args) {
        Calculator calculator = new Calculator();
        List<String> history = new ArrayList<>();

        try (Scanner scanner = new Scanner(System.in)) {
            boolean running = true;
            while (running) {
                System.out.println(MENU);
                System.out.print("Select an option (0-8): ");
                String choice = scanner.nextLine().trim();

                switch (choice) {
                    case "0" -> {
                        running = false;
                        System.out.println("Exiting Calculator. Goodbye!");
                    }
                    case "8" -> printHistory(history);
                    case "7" -> handleSquareRoot(scanner, calculator, history);
                    case "1", "2", "3", "4", "5", "6" -> handleBinaryOperation(choice, scanner, calculator, history);
                    default -> System.out.println("Invalid menu choice. Please enter a number from 0 to 8.");
                }
            }
        }
    }

    private static void handleBinaryOperation(
            String choice,
            Scanner scanner,
            Calculator calculator,
            List<String> history
    ) {
        String operator = switch (choice) {
            case "1" -> "+";
            case "2" -> "-";
            case "3" -> "*";
            case "4" -> "/";
            case "5" -> "%";
            case "6" -> "^";
            default -> throw new InvalidOperationException("Invalid menu selection.");
        };

        try {
            double first = readDouble(scanner, "Enter first number: ");
            double second = readDouble(scanner, "Enter second number: ");
            double result = calculator.calculate(first, second, operator);
            String entry = String.format("%.6g %s %.6g = %.6g", first, operator, second, result);
            history.add(entry);
            System.out.println("Result: " + entry);
        } catch (DivisionByZeroException | InvalidOperationException ex) {
            System.out.println("Math Error: " + ex.getMessage());
        } catch (NumberFormatException ex) {
            System.out.println("Input Error: Please enter valid numeric values.");
        }
    }

    private static void handleSquareRoot(Scanner scanner, Calculator calculator, List<String> history) {
        try {
            double value = readDouble(scanner, "Enter number: ");
            double result = calculator.squareRoot(value);
            String entry = String.format("sqrt(%.6g) = %.6g", value, result);
            history.add(entry);
            System.out.println("Result: " + entry);
        } catch (InvalidOperationException ex) {
            System.out.println("Math Error: " + ex.getMessage());
        } catch (NumberFormatException ex) {
            System.out.println("Input Error: Please enter a valid numeric value.");
        }
    }

    private static double readDouble(Scanner scanner, String prompt) {
        System.out.print(prompt);
        String raw = scanner.nextLine().trim();
        return Double.parseDouble(raw);
    }

    private static void printHistory(List<String> history) {
        if (history.isEmpty()) {
            System.out.println("No calculations recorded in this session.");
            return;
        }
        System.out.println("--- Session History ---");
        for (int i = 0; i < history.size(); i++) {
            System.out.printf("%d. %s%n", i + 1, history.get(i));
        }
    }
}
