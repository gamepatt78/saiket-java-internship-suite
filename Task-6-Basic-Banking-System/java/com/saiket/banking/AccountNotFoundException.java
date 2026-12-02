package com.saiket.banking;

/**
 * Thrown when an account number cannot be located in the bank registry.
 */
public class AccountNotFoundException extends RuntimeException {

    public AccountNotFoundException(String accountNumber) {
        super("Account not found: " + accountNumber);
    }
}
