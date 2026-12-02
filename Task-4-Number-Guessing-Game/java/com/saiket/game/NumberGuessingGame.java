package com.saiket.game;

import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Random;

/**
 * Core game state and guess evaluation engine for Task 4.
 */
public class NumberGuessingGame {

    private final int min;
    private final int max;
    private final int targetNumber;
    private final List<Integer> guessHistory = new ArrayList<>();
    private boolean solved;

    public NumberGuessingGame(int min, int max) {
        this(min, max, new Random().nextInt(max - min + 1) + min);
    }

    public NumberGuessingGame(int min, int max, int fixedTarget) {
        if (min >= max) {
            throw new IllegalArgumentException("Lower bound must be strictly less than upper bound.");
        }
        if (fixedTarget < min || fixedTarget > max) {
            throw new IllegalArgumentException("Target number must lie within bounds.");
        }
        this.min = min;
        this.max = max;
        this.targetNumber = fixedTarget;
    }

    public GuessOutcome makeGuess(int guess) {
        if (solved) {
            throw new IllegalStateException("Game is already solved. Start a new round.");
        }
        if (guess < min || guess > max) {
            throw new IllegalArgumentException(
                    String.format("Guess must be between %d and %d.", min, max)
            );
        }

        guessHistory.add(guess);
        if (guess < targetNumber) {
            return GuessOutcome.TOO_LOW;
        }
        if (guess > targetNumber) {
            return GuessOutcome.TOO_HIGH;
        }
        solved = true;
        return GuessOutcome.CORRECT;
    }

    public int getAttempts() {
        return guessHistory.size();
    }

    public List<Integer> getGuessHistory() {
        return Collections.unmodifiableList(guessHistory);
    }

    public boolean isSolved() {
        return solved;
    }

    public int getMin() {
        return min;
    }

    public int getMax() {
        return max;
    }
}
