package com.saiket.banking;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.concurrent.atomic.AtomicLong;

/**
 * Application service coordinating account creation, transactions, and transfers.
 */
public class BankingService {

    private final Map<String, BankAccount> accounts = new LinkedHashMap<>();
    private final AtomicLong accountSequence = new AtomicLong(1001);

    public SavingsAccount openSavingsAccount(
            String holderName,
            BigDecimal initialDeposit,
            BigDecimal minimumBalance,
            BigDecimal annualRate
    ) {
        String number = "SAV-" + accountSequence.getAndIncrement();
        SavingsAccount account = new SavingsAccount(number, holderName, initialDeposit, minimumBalance, annualRate);
        accounts.put(number, account);
        return account;
    }

    public CheckingAccount openCheckingAccount(
            String holderName,
            BigDecimal initialDeposit,
            BigDecimal overdraftLimit
    ) {
        String number = "CHK-" + accountSequence.getAndIncrement();
        CheckingAccount account = new CheckingAccount(number, holderName, initialDeposit, overdraftLimit);
        accounts.put(number, account);
        return account;
    }

    public BankAccount getAccount(String accountNumber) {
        BankAccount account = accounts.get(accountNumber);
        if (account == null) {
            throw new AccountNotFoundException(accountNumber);
        }
        return account;
    }

    public List<BankAccount> listAccounts() {
        return new ArrayList<>(accounts.values());
    }

    public void deposit(String accountNumber, BigDecimal amount, String note) {
        getAccount(accountNumber).deposit(amount, note);
    }

    public void withdraw(String accountNumber, BigDecimal amount, String note) {
        getAccount(accountNumber).withdraw(amount, note);
    }

    public void transfer(String fromAccountNumber, String toAccountNumber, BigDecimal amount) {
        if (fromAccountNumber.equals(toAccountNumber)) {
            throw new IllegalArgumentException("Source and destination accounts must differ.");
        }
        BankAccount source = getAccount(fromAccountNumber);
        BankAccount target = getAccount(toAccountNumber);

        source.debitTransfer(amount, target.getAccountNumber());
        target.creditTransfer(amount, source.getAccountNumber());
    }
}
