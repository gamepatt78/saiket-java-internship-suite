package com.saiket.banking;

import java.math.BigDecimal;

/**
 * Self-contained unit test suite for BankingService and account inheritance rules.
 */
public class BankingSystemTest {

    public static void main(String[] args) {
        BankingService bank = new BankingService();

        SavingsAccount savings = bank.openSavingsAccount(
                "Aarav Sharma", new BigDecimal("500.00"), new BigDecimal("100.00"), new BigDecimal("0.06")
        );
        CheckingAccount checking = bank.openCheckingAccount(
                "Aarav Sharma", new BigDecimal("200.00"), new BigDecimal("150.00")
        );

        bank.deposit(savings.getAccountNumber(), new BigDecimal("250.00"), "Bonus");
        if (savings.getBalance().compareTo(new BigDecimal("750.00")) != 0) {
            throw new AssertionError("Expected savings balance 750.00");
        }

        // Savings minimum balance rule
        try {
            bank.withdraw(savings.getAccountNumber(), new BigDecimal("700.00"), "Too much");
            throw new AssertionError("Expected InsufficientFundsException when breaching minimum balance");
        } catch (InsufficientFundsException expected) {
            // Expected
        }

        // Checking overdraft rule allows down to -150.00
        bank.withdraw(checking.getAccountNumber(), new BigDecimal("300.00"), "Overdraft draw");
        if (checking.getBalance().compareTo(new BigDecimal("-100.00")) != 0) {
            throw new AssertionError("Expected checking balance -100.00");
        }

        // Transfer from savings to checking
        bank.transfer(savings.getAccountNumber(), checking.getAccountNumber(), new BigDecimal("150.00"));
        if (savings.getBalance().compareTo(new BigDecimal("600.00")) != 0) {
            throw new AssertionError("Expected savings 600.00 after transfer");
        }
        if (checking.getBalance().compareTo(new BigDecimal("50.00")) != 0) {
            throw new AssertionError("Expected checking 50.00 after transfer");
        }

        if (savings.getTransactionHistory().size() != 3) {
            throw new AssertionError("Expected 3 transactions on savings");
        }

        System.out.println("All BankingSystemTest assertions passed.");
    }
}
