package com.saiket.banking;

import java.math.BigDecimal;
import java.time.Instant;

/**
 * Immutable ledger record representing a single account transaction.
 */
public record Transaction(
        String id,
        TransactionType type,
        BigDecimal amount,
        BigDecimal balanceAfter,
        String note,
        Instant timestamp
) {
}
