package com.saiket.banking;

import java.math.BigDecimal;

/**
 * Savings account enforcing a minimum balance floor and supporting interest accrual.
 */
public class SavingsAccount extends BankAccount {

    private final BigDecimal minimumBalance;
    private final BigDecimal annualInterestRate;

    public SavingsAccount(
            String accountNumber,
            String holderName,
            BigDecimal initialDeposit,
            BigDecimal minimumBalance,
            BigDecimal annualInterestRate
    ) {
        super(accountNumber, holderName, AccountType.SAVINGS, initialDeposit);
        BigDecimal floor = minimumBalance == null ? BigDecimal.ZERO : scaleAmount(minimumBalance);
        if (floor.compareTo(BigDecimal.ZERO) < 0) {
            throw new InvalidAmountException("Minimum balance cannot be negative.");
        }
        if (this.balance.compareTo(floor) < 0) {
            throw new InsufficientFundsException("Opening deposit must meet minimum balance of " + floor);
        }
        this.minimumBalance = floor;
        this.annualInterestRate = annualInterestRate == null ? new BigDecimal("0.04") : annualInterestRate;
    }

    @Override
    protected void validateWithdrawal(BigDecimal amount) {
        BigDecimal projected = balance.subtract(amount);
        if (projected.compareTo(minimumBalance) < 0) {
            throw new InsufficientFundsException(
                    String.format("Withdrawal denied: balance cannot fall below minimum %s.", minimumBalance)
            );
        }
    }

    public synchronized BigDecimal applyMonthlyInterest() {
        BigDecimal monthlyRate = annualInterestRate.divide(new BigDecimal("12"), 8, java.math.RoundingMode.HALF_UP);
        BigDecimal interest = scaleAmount(balance.multiply(monthlyRate));
        if (interest.compareTo(BigDecimal.ZERO) > 0) {
            balance = scaleAmount(balance.add(interest));
            recordTransaction(TransactionType.INTEREST, interest, "Monthly interest credit");
        }
        return interest;
    }

    public BigDecimal getMinimumBalance() {
        return minimumBalance;
    }

    public BigDecimal getAnnualInterestRate() {
        return annualInterestRate;
    }
}
