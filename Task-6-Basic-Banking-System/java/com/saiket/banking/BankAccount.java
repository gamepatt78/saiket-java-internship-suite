package com.saiket.banking;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.UUID;

/**
 * Abstract base class for bank accounts demonstrating encapsulation and inheritance.
 */
public abstract class BankAccount {

    private final String accountNumber;
    private final String holderName;
    private final AccountType accountType;
    protected BigDecimal balance;
    private final List<Transaction> transactions = new ArrayList<>();

    protected BankAccount(String accountNumber, String holderName, AccountType accountType, BigDecimal initialDeposit) {
        if (accountNumber == null || accountNumber.isBlank()) {
            throw new IllegalArgumentException("Account number is required.");
        }
        if (holderName == null || holderName.isBlank()) {
            throw new IllegalArgumentException("Account holder name is required.");
        }
        if (initialDeposit == null || initialDeposit.compareTo(BigDecimal.ZERO) < 0) {
            throw new InvalidAmountException("Initial deposit cannot be negative.");
        }
        this.accountNumber = accountNumber.trim();
        this.holderName = holderName.trim();
        this.accountType = accountType;
        this.balance = scaleAmount(initialDeposit);
        if (this.balance.compareTo(BigDecimal.ZERO) > 0) {
            recordTransaction(TransactionType.DEPOSIT, this.balance, "Opening deposit");
        }
    }

    public synchronized void deposit(BigDecimal amount, String note) {
        BigDecimal valid = requirePositive(amount);
        balance = scaleAmount(balance.add(valid));
        recordTransaction(TransactionType.DEPOSIT, valid, note == null || note.isBlank() ? "Deposit" : note.trim());
    }

    public synchronized void withdraw(BigDecimal amount, String note) {
        BigDecimal valid = requirePositive(amount);
        validateWithdrawal(valid);
        balance = scaleAmount(balance.subtract(valid));
        recordTransaction(TransactionType.WITHDRAWAL, valid, note == null || note.isBlank() ? "Withdrawal" : note.trim());
    }

    protected abstract void validateWithdrawal(BigDecimal amount);

    synchronized void creditTransfer(BigDecimal amount, String sourceAccount) {
        BigDecimal valid = requirePositive(amount);
        balance = scaleAmount(balance.add(valid));
        recordTransaction(TransactionType.TRANSFER_IN, valid, "Transfer from " + sourceAccount);
    }

    synchronized void debitTransfer(BigDecimal amount, String targetAccount) {
        BigDecimal valid = requirePositive(amount);
        validateWithdrawal(valid);
        balance = scaleAmount(balance.subtract(valid));
        recordTransaction(TransactionType.TRANSFER_OUT, valid, "Transfer to " + targetAccount);
    }

    protected void recordTransaction(TransactionType type, BigDecimal amount, String note) {
        transactions.add(new Transaction(
                UUID.randomUUID().toString(),
                type,
                scaleAmount(amount),
                balance,
                note,
                Instant.now()
        ));
    }

    protected static BigDecimal requirePositive(BigDecimal amount) {
        if (amount == null || amount.compareTo(BigDecimal.ZERO) <= 0) {
            throw new InvalidAmountException("Amount must be greater than zero.");
        }
        return scaleAmount(amount);
    }

    protected static BigDecimal scaleAmount(BigDecimal value) {
        return value.setScale(2, RoundingMode.HALF_UP);
    }

    public String getAccountNumber() {
        return accountNumber;
    }

    public String getHolderName() {
        return holderName;
    }

    public AccountType getAccountType() {
        return accountType;
    }

    public synchronized BigDecimal getBalance() {
        return balance;
    }

    public synchronized List<Transaction> getTransactionHistory() {
        return Collections.unmodifiableList(new ArrayList<>(transactions));
    }
}
