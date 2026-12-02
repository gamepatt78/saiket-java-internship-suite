package com.saiket.game;

/**
 * Self-contained unit test suite for NumberGuessingGame.
 */
public class NumberGuessingGameTest {

    public static void main(String[] args) {
        NumberGuessingGame game = new NumberGuessingGame(1, 100, 42);

        if (game.makeGuess(20) != GuessOutcome.TOO_LOW) {
            throw new AssertionError("Expected TOO_LOW for 20");
        }
        if (game.makeGuess(75) != GuessOutcome.TOO_HIGH) {
            throw new AssertionError("Expected TOO_HIGH for 75");
        }
        if (game.makeGuess(42) != GuessOutcome.CORRECT) {
            throw new AssertionError("Expected CORRECT for 42");
        }
        if (!game.isSolved() || game.getAttempts() != 3) {
            throw new AssertionError("Expected solved state with 3 attempts");
        }

        try {
            game.makeGuess(50);
            throw new AssertionError("Expected IllegalStateException after winning");
        } catch (IllegalStateException expected) {
            // Expected
        }

        NumberGuessingGame bounded = new NumberGuessingGame(1, 10, 5);
        try {
            bounded.makeGuess(99);
            throw new AssertionError("Expected IllegalArgumentException for out-of-range guess");
        } catch (IllegalArgumentException expected) {
            // Expected
        }

        System.out.println("All NumberGuessingGameTest assertions passed.");
    }
}
