'use strict';

const crypto = require('node:crypto');

function formatCents(cents) {
  return Number((cents / 100).toFixed(2));
}

function createBankingService({ db, auth, AppError }) {
  function toCentsOrThrow(rawAmount, label = 'Amount', allowZero = false) {
    const num = Number(rawAmount);
    if (rawAmount === '' || rawAmount === null || rawAmount === undefined || !Number.isFinite(num)) {
      throw new AppError(400, `${label} must be a valid number.`, 'INVALID_AMOUNT');
    }
    const cents = Math.round(num * 100);
    if (allowZero ? cents < 0 : cents <= 0) {
      throw new AppError(
        400,
        allowZero ? `${label} cannot be negative.` : `${label} must be greater than zero.`,
        'INVALID_AMOUNT'
      );
    }
    return cents;
  }

  function mapAccount(row) {
    return {
      id: row.id,
      accountNumber: row.account_number,
      holderName: row.holder_name,
      accountType: row.account_type,
      balance: formatCents(row.balance_cents),
      balanceCents: row.balance_cents,
      minimumBalance: formatCents(row.min_balance_cents),
      overdraftLimit: formatCents(row.overdraft_limit_cents),
      annualInterestRatePct: Number((row.interest_rate_bps / 100).toFixed(2)),
      createdAt: row.created_at,
    };
  }

  function mapTransaction(row) {
    return {
      id: row.id,
      type: row.type,
      amount: formatCents(row.amount_cents),
      balanceAfter: formatCents(row.balance_after_cents),
      note: row.note,
      createdAt: row.created_at,
    };
  }

  function requireOwnedAccount(accountNumber, userId) {
    const clean = typeof accountNumber === 'string' ? accountNumber.trim().toUpperCase() : '';
    const row = db
      .prepare('SELECT * FROM bank_accounts WHERE account_number = ? AND user_id = ?')
      .get(clean, userId);
    if (!row) {
      throw new AppError(404, `Account ${clean || '(missing)'} not found.`, 'ACCOUNT_NOT_FOUND');
    }
    return row;
  }

  function validateWithdrawalLimit(account, amountCents) {
    if (account.account_type === 'SAVINGS') {
      const projected = account.balance_cents - amountCents;
      if (projected < account.min_balance_cents) {
        throw new AppError(
          400,
          `Withdrawal denied: Savings account must maintain minimum balance of $${formatCents(account.min_balance_cents).toFixed(2)}.`,
          'INSUFFICIENT_FUNDS'
        );
      }
      return;
    }

    const available = account.balance_cents + account.overdraft_limit_cents;
    if (amountCents > available) {
      throw new AppError(
        400,
        `Withdrawal exceeds available balance + overdraft limit ($${formatCents(available).toFixed(2)}).`,
        'INSUFFICIENT_FUNDS'
      );
    }
  }

  function runInTransaction(fn) {
    db.exec('BEGIN IMMEDIATE');
    try {
      const result = fn();
      db.exec('COMMIT');
      return result;
    } catch (err) {
      db.exec('ROLLBACK');
      throw err;
    }
  }

  function generateAccountNumber(type) {
    const prefix = type === 'SAVINGS' ? 'SAV' : 'CHK';
    const suffix = crypto.randomInt(100000, 999999);
    return `${prefix}-${suffix}`;
  }

  return {
    async handle(req, res, pathname, readJsonBody, sendJson) {
      if (req.method === 'GET' && pathname === '/api/tasks/banking/accounts') {
        const user = auth.requireUser(req);
        const rows = db
          .prepare('SELECT * FROM bank_accounts WHERE user_id = ? ORDER BY id ASC')
          .all(user.id);
        const accounts = rows.map(mapAccount);
        const totalBalanceCents = rows.reduce((sum, r) => sum + r.balance_cents, 0);
        sendJson(res, 200, {
          accounts,
          totalBalance: formatCents(totalBalanceCents),
        });
        return true;
      }

      if (req.method === 'POST' && pathname === '/api/tasks/banking/accounts') {
        const user = auth.requireUser(req);
        const body = await readJsonBody(req);
        const accountType = String(body.accountType || '').trim().toUpperCase();
        if (accountType !== 'SAVINGS' && accountType !== 'CHECKING') {
          throw new AppError(400, 'Account type must be SAVINGS or CHECKING.', 'VALIDATION_ERROR');
        }
        const holderName =
          typeof body.holderName === 'string' && body.holderName.trim() ? body.holderName.trim() : user.name;
        if (holderName.length < 2 || holderName.length > 80) {
          throw new AppError(400, 'Account holder name must be 2–80 characters.', 'VALIDATION_ERROR');
        }

        const initialDepositCents = toCentsOrThrow(body.initialDeposit ?? 0, 'Initial deposit', true);
        let minBalanceCents = 0;
        let overdraftLimitCents = 0;
        let interestRateBps = 0;

        if (accountType === 'SAVINGS') {
          minBalanceCents = toCentsOrThrow(body.minimumBalance ?? 100, 'Minimum balance', true);
          interestRateBps = 400; // 4.00% APY
          if (initialDepositCents < minBalanceCents) {
            throw new AppError(
              400,
              `Opening deposit must meet the minimum balance of $${formatCents(minBalanceCents).toFixed(2)}.`,
              'INSUFFICIENT_OPENING_DEPOSIT'
            );
          }
        } else {
          overdraftLimitCents = toCentsOrThrow(body.overdraftLimit ?? 250, 'Overdraft limit', true);
        }

        const now = new Date().toISOString();
        const created = runInTransaction(() => {
          let accountNumber = generateAccountNumber(accountType);
          while (db.prepare('SELECT 1 FROM bank_accounts WHERE account_number = ?').get(accountNumber)) {
            accountNumber = generateAccountNumber(accountType);
          }

          const info = db
            .prepare(
              `INSERT INTO bank_accounts (
                 user_id, account_number, holder_name, account_type, balance_cents,
                 min_balance_cents, overdraft_limit_cents, interest_rate_bps, created_at
               ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
            )
            .run(
              user.id,
              accountNumber,
              holderName,
              accountType,
              initialDepositCents,
              minBalanceCents,
              overdraftLimitCents,
              interestRateBps,
              now
            );

          const accountId = Number(info.lastInsertRowid);
          if (initialDepositCents > 0) {
            db.prepare(
              `INSERT INTO bank_transactions (id, account_id, type, amount_cents, balance_after_cents, note, created_at)
               VALUES (?, ?, 'DEPOSIT', ?, ?, 'Opening deposit', ?)`
            ).run(crypto.randomUUID(), accountId, initialDepositCents, initialDepositCents, now);
          }

          return db.prepare('SELECT * FROM bank_accounts WHERE id = ?').get(accountId);
        });

        sendJson(res, 201, { account: mapAccount(created) });
        return true;
      }

      const txMatch = /^\/api\/tasks\/banking\/accounts\/([A-Za-z0-9-]+)\/transactions$/.exec(pathname);
      if (req.method === 'GET' && txMatch) {
        const user = auth.requireUser(req);
        const account = requireOwnedAccount(txMatch[1], user.id);
        const rows = db
          .prepare('SELECT * FROM bank_transactions WHERE account_id = ? ORDER BY created_at DESC, rowid DESC LIMIT 100')
          .all(account.id);
        sendJson(res, 200, {
          account: mapAccount(account),
          transactions: rows.map(mapTransaction),
        });
        return true;
      }

      if (req.method === 'POST' && pathname === '/api/tasks/banking/deposit') {
        const user = auth.requireUser(req);
        const body = await readJsonBody(req);
        const amountCents = toCentsOrThrow(body.amount, 'Deposit amount', false);
        const note = typeof body.note === 'string' && body.note.trim() ? body.note.trim().slice(0, 120) : 'Deposit';

        const updated = runInTransaction(() => {
          const account = requireOwnedAccount(body.accountNumber, user.id);
          const nextBalance = account.balance_cents + amountCents;
          const now = new Date().toISOString();

          db.prepare('UPDATE bank_accounts SET balance_cents = ? WHERE id = ?').run(nextBalance, account.id);
          db.prepare(
            `INSERT INTO bank_transactions (id, account_id, type, amount_cents, balance_after_cents, note, created_at)
             VALUES (?, ?, 'DEPOSIT', ?, ?, ?, ?)`
          ).run(crypto.randomUUID(), account.id, amountCents, nextBalance, note, now);

          return db.prepare('SELECT * FROM bank_accounts WHERE id = ?').get(account.id);
        });

        sendJson(res, 200, { account: mapAccount(updated) });
        return true;
      }

      if (req.method === 'POST' && pathname === '/api/tasks/banking/withdraw') {
        const user = auth.requireUser(req);
        const body = await readJsonBody(req);
        const amountCents = toCentsOrThrow(body.amount, 'Withdrawal amount', false);
        const note = typeof body.note === 'string' && body.note.trim() ? body.note.trim().slice(0, 120) : 'Withdrawal';

        const updated = runInTransaction(() => {
          const account = requireOwnedAccount(body.accountNumber, user.id);
          validateWithdrawalLimit(account, amountCents);
          const nextBalance = account.balance_cents - amountCents;
          const now = new Date().toISOString();

          db.prepare('UPDATE bank_accounts SET balance_cents = ? WHERE id = ?').run(nextBalance, account.id);
          db.prepare(
            `INSERT INTO bank_transactions (id, account_id, type, amount_cents, balance_after_cents, note, created_at)
             VALUES (?, ?, 'WITHDRAWAL', ?, ?, ?, ?)`
          ).run(crypto.randomUUID(), account.id, amountCents, nextBalance, note, now);

          return db.prepare('SELECT * FROM bank_accounts WHERE id = ?').get(account.id);
        });

        sendJson(res, 200, { account: mapAccount(updated) });
        return true;
      }

      if (req.method === 'POST' && pathname === '/api/tasks/banking/transfer') {
        const user = auth.requireUser(req);
        const body = await readJsonBody(req);
        const fromNumber = typeof body.fromAccountNumber === 'string' ? body.fromAccountNumber.trim().toUpperCase() : '';
        const toNumber = typeof body.toAccountNumber === 'string' ? body.toAccountNumber.trim().toUpperCase() : '';
        if (!fromNumber || !toNumber) {
          throw new AppError(400, 'Both source and destination account numbers are required.', 'VALIDATION_ERROR');
        }
        if (fromNumber === toNumber) {
          throw new AppError(400, 'Source and destination accounts must differ.', 'VALIDATION_ERROR');
        }
        const amountCents = toCentsOrThrow(body.amount, 'Transfer amount', false);

        const result = runInTransaction(() => {
          const source = requireOwnedAccount(fromNumber, user.id);
          const target = requireOwnedAccount(toNumber, user.id);
          validateWithdrawalLimit(source, amountCents);

          const nextSourceBal = source.balance_cents - amountCents;
          const nextTargetBal = target.balance_cents + amountCents;
          const now = new Date().toISOString();

          db.prepare('UPDATE bank_accounts SET balance_cents = ? WHERE id = ?').run(nextSourceBal, source.id);
          db.prepare('UPDATE bank_accounts SET balance_cents = ? WHERE id = ?').run(nextTargetBal, target.id);

          db.prepare(
            `INSERT INTO bank_transactions (id, account_id, type, amount_cents, balance_after_cents, note, created_at)
             VALUES (?, ?, 'TRANSFER_OUT', ?, ?, ?, ?)`
          ).run(crypto.randomUUID(), source.id, amountCents, nextSourceBal, `Transfer to ${target.account_number}`, now);

          db.prepare(
            `INSERT INTO bank_transactions (id, account_id, type, amount_cents, balance_after_cents, note, created_at)
             VALUES (?, ?, 'TRANSFER_IN', ?, ?, ?, ?)`
          ).run(crypto.randomUUID(), target.id, amountCents, nextTargetBal, `Transfer from ${source.account_number}`, now);

          return {
            fromAccount: mapAccount(db.prepare('SELECT * FROM bank_accounts WHERE id = ?').get(source.id)),
            toAccount: mapAccount(db.prepare('SELECT * FROM bank_accounts WHERE id = ?').get(target.id)),
          };
        });

        sendJson(res, 200, result);
        return true;
      }

      const interestMatch = /^\/api\/tasks\/banking\/accounts\/([A-Za-z0-9-]+)\/interest$/.exec(pathname);
      if (req.method === 'POST' && interestMatch) {
        const user = auth.requireUser(req);
        const result = runInTransaction(() => {
          const account = requireOwnedAccount(interestMatch[1], user.id);
          if (account.account_type !== 'SAVINGS') {
            throw new AppError(400, 'Interest accrual only applies to Savings accounts.', 'INVALID_ACCOUNT_TYPE');
          }
          const interestCents = Math.round((account.balance_cents * (account.interest_rate_bps / 10000)) / 12);
          if (interestCents <= 0) {
            return { account: mapAccount(account), interestCredited: 0 };
          }
          const nextBal = account.balance_cents + interestCents;
          const now = new Date().toISOString();
          db.prepare('UPDATE bank_accounts SET balance_cents = ? WHERE id = ?').run(nextBal, account.id);
          db.prepare(
            `INSERT INTO bank_transactions (id, account_id, type, amount_cents, balance_after_cents, note, created_at)
             VALUES (?, ?, 'INTEREST', ?, ?, 'Monthly interest credit', ?)`
          ).run(crypto.randomUUID(), account.id, interestCents, nextBal, now);
          return {
            account: mapAccount(db.prepare('SELECT * FROM bank_accounts WHERE id = ?').get(account.id)),
            interestCredited: formatCents(interestCents),
          };
        });

        sendJson(res, 200, result);
        return true;
      }

      return false;
    },
  };
}

module.exports = { createBankingService, formatCents };
