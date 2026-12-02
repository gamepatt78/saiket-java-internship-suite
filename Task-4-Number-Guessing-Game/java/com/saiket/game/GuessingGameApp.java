package com.saiket.game;

import java.util.Scanner;

/**
 * Interactive CLI entry point for Task 4: Number Guessing Game.
 */
public class GuessingGameApp {

    public static void main(String[] args) {
        try (Scanner scanner = new Scanner(System.in)) {
            boolean playAgain = true;
            while (playAgain) {
                System.out.println("\n=== SaiKet Systems — Number Guessing Game (Task 4) ===");
                System.out.println("Select difficulty: 1) Easy (1-50)  2) Standard (1-100)  3) Hard (1-500)");
                System.out.print("Choice (default 2): ");
                String diff = scanner.nextLine().trim();
                int max = switch (diff) {
                    case "1" -> 50;
                    case "3" -> 500;
                    default -> 100;
                };

                NumberGuessingGame game = new NumberGuessingGame(1, max);
                System.out.printf("I have chosen a number between 1 and %d. Start guessing!%n", max);

                while (!game.isSolved()) {
                    System.out.print("Enter your guess: ");
                    try {
                        int guess = Integer.parseInt(scanner.nextLine().trim());
                        GuessOutcome outcome = game.makeGuess(guess);
                        switch (outcome) {
                            case TOO_LOW -> System.out.println("Too low! Try a higher number.");
                            case TOO_HIGH -> System.out.println("Too high! Try a lower number.");
                            case CORRECT -> System.out.printf(
                                    "Correct! You solved it in %d attempts. History: %s%n",
                                    game.getAttempts(),
                                    game.getGuessHistory()
                            );
                        }
                    } catch (NumberFormatException ex) {
                        System.out.println("Input Error: Please enter a whole integer.");
                    } catch (IllegalArgumentException ex) {
                        System.out.println("Range Error: " + ex.getMessage());
                    }
                }

                System.out.print("Play another round? (y/n): ");
                playAgain = scanner.nextLine().trim().equalsIgnoreCase("y");
            }
        }
    }
}
