package com.saiket.banking;

import java.math.BigDecimal;
import java.util.List;
import java.util.Scanner;

/**
 * Interactive CLI entry point for Task 6: Basic Banking System.
 */
public class BankingApp {

    public static void main(String[] args) {
        BankingService service = new BankingService();
        try (Scanner scanner = new Scanner(System.in)) {
            boolean running = true;
            while (running) {
                System.out.println("\n=== SaiKet Systems — Banking System (Task 6) ===");
                System.out.println("1. Open Savings Account");
                System.out.println("2. Open Checking Account");
                System.out.println("3. Deposit");
                System.out.println("4. Withdraw");
                System.out.println("5. Transfer");
                System.out.println("6. View Account & History");
                System.out.println("7. List All Accounts");
                System.out.println("0. Exit");
                System.out.print("Select option: ");

                String choice = scanner.nextLine().trim();
                try {
                    switch (choice) {
                        case "0" -> {
                            running = false;
                            System.out.println("Goodbye!");
                        }
                        case "1" -> {
                            System.out.print("Account holder name: ");
                            String name = scanner.nextLine();
                            System.out.print("Initial deposit: ");
                            BigDecimal deposit = new BigDecimal(scanner.nextLine().trim());
                            System.out.print("Minimum balance (e.g. 100): ");
                            BigDecimal min = new BigDecimal(scanner.nextLine().trim());
                            SavingsAccount acc = service.openSavingsAccount(name, deposit, min, new BigDecimal("0.04"));
                            System.out.printf("Opened %s for %s with balance %s%n",
                                    acc.getAccountNumber(), acc.getHolderName(), acc.getBalance());
                        }
                        case "2" -> {
                            System.out.print("Account holder name: ");
                            String name = scanner.nextLine();
                            System.out.print("Initial deposit: ");
                            BigDecimal deposit = new BigDecimal(scanner.nextLine().trim());
                            System.out.print("Overdraft limit (e.g. 250): ");
                            BigDecimal overdraft = new BigDecimal(scanner.nextLine().trim());
                            CheckingAccount acc = service.openCheckingAccount(name, deposit, overdraft);
                            System.out.printf("Opened %s for %s with balance %s%n",
                                    acc.getAccountNumber(), acc.getHolderName(), acc.getBalance());
                        }
                        case "3" -> {
                            System.out.print("Account number: ");
                            String num = scanner.nextLine().trim();
                            System.out.print("Amount: ");
                            BigDecimal amount = new BigDecimal(scanner.nextLine().trim());
                            service.deposit(num, amount, "CLI deposit");
                            System.out.println("New balance: " + service.getAccount(num).getBalance());
                        }
                        case "4" -> {
                            System.out.print("Account number: ");
                            String num = scanner.nextLine().trim();
                            System.out.print("Amount: ");
                            BigDecimal amount = new BigDecimal(scanner.nextLine().trim());
                            service.withdraw(num, amount, "CLI withdrawal");
                            System.out.println("New balance: " + service.getAccount(num).getBalance());
                        }
                        case "5" -> {
                            System.out.print("From account: ");
                            String from = scanner.nextLine().trim();
                            System.out.print("To account: ");
                            String to = scanner.nextLine().trim();
                            System.out.print("Amount: ");
                            BigDecimal amount = new BigDecimal(scanner.nextLine().trim());
                            service.transfer(from, to, amount);
                            System.out.println("Transfer completed.");
                        }
                        case "6" -> {
                            System.out.print("Account number: ");
                            BankAccount acc = service.getAccount(scanner.nextLine().trim());
                            System.out.printf("%s (%s) — Holder: %s — Balance: %s%n",
                                    acc.getAccountNumber(), acc.getAccountType(), acc.getHolderName(), acc.getBalance());
                            for (Transaction tx : acc.getTransactionHistory()) {
                                System.out.printf("  [%s] %s %s | Balance: %s | %s%n",
                                        tx.timestamp(), tx.type(), tx.amount(), tx.balanceAfter(), tx.note());
                            }
                        }
                        case "7" -> {
                            List<BankAccount> all = service.listAccounts();
                            if (all.isEmpty()) {
                                System.out.println("No accounts opened yet.");
                            } else {
                                all.forEach(a -> System.out.printf("%s (%s) — %s — Balance: %s%n",
                                        a.getAccountNumber(), a.getAccountType(), a.getHolderName(), a.getBalance()));
                            }
                        }
                        default -> System.out.println("Invalid option.");
                    }
                } catch (NumberFormatException ex) {
                    System.out.println("Input Error: Invalid numeric format.");
                } catch (RuntimeException ex) {
                    System.out.println("Banking Error: " + ex.getMessage());
                }
            }
        }
    }
}
