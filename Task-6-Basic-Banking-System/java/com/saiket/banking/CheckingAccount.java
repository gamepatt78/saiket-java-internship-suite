package com.saiket.banking;

import java.math.BigDecimal;

/**
 * Checking account supporting a configurable overdraft limit.
 */
public class CheckingAccount extends BankAccount {

    private final BigDecimal overdraftLimit;

    public CheckingAccount(
            String accountNumber,
            String holderName,
            BigDecimal initialDeposit,
            BigDecimal overdraftLimit
    ) {
        super(accountNumber, holderName, AccountType.CHECKING, initialDeposit);
        BigDecimal limit = overdraftLimit == null ? BigDecimal.ZERO : scaleAmount(overdraftLimit);
        if (limit.compareTo(BigDecimal.ZERO) < 0) {
            throw new InvalidAmountException("Overdraft limit cannot be negative.");
        }
        this.overdraftLimit = limit;
    }

    @Override
    protected void validateWithdrawal(BigDecimal amount) {
        BigDecimal available = balance.add(overdraftLimit);
        if (amount.compareTo(available) > 0) {
            throw new InsufficientFundsException(
                    String.format("Withdrawal of %s exceeds available balance + overdraft (%s).", amount, available)
            );
        }
    }

    public BigDecimal getOverdraftLimit() {
        return overdraftLimit;
    }
}
