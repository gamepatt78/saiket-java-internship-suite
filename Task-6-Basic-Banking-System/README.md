# Task 6: Basic Banking System

Object-oriented banking engine demonstrating inheritance (`BankAccount` -> `SavingsAccount` & `CheckingAccount`), minimum balance and overdraft rules, atomic account-to-account transfers, monthly interest accrual, and full transaction ledger history.

## Structure
- `java/com/saiket/banking/` — `BankAccount`, `SavingsAccount`, `CheckingAccount`, `Transaction`, `BankingService`, `BankingApp`, `BankingSystemTest`, and domain exceptions.
- `web/banking.service.js` — Authenticated REST API (`/api/tasks/banking/*`) using integer-cent SQLite transactions.
- `web/banking.view.js` — Lazy-loaded frontend banking portal.

## Compile & Run Java CLI (JDK 17+)
```bash
javac -d out java/com/saiket/banking/*.java
java -cp out com.saiket.banking.BankingSystemTest
java -cp out com.saiket.banking.BankingApp
```
