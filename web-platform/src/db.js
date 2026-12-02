'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { DatabaseSync } = require('node:sqlite');

function initializeDatabase(dbPath) {
  if (dbPath !== ':memory:') {
    fs.mkdirSync(path.dirname(dbPath), { recursive: true });
  }
  const db = new DatabaseSync(dbPath);
  db.exec('PRAGMA journal_mode = WAL;');
  db.exec('PRAGMA foreign_keys = ON;');

  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS sessions (
      token_hash TEXT PRIMARY KEY,
      user_id INTEGER NOT NULL,
      expires_at TEXT NOT NULL,
      created_at TEXT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS calculator_history (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      expression TEXT NOT NULL,
      operator TEXT NOT NULL,
      operand_a REAL NOT NULL,
      operand_b REAL,
      result REAL NOT NULL,
      created_at TEXT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS temperature_history (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      input_value REAL NOT NULL,
      from_scale TEXT NOT NULL,
      to_scale TEXT NOT NULL,
      output_value REAL NOT NULL,
      created_at TEXT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS todos (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      title TEXT NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      priority TEXT NOT NULL DEFAULT 'MEDIUM',
      status TEXT NOT NULL DEFAULT 'PENDING',
      due_date TEXT,
      created_at TEXT NOT NULL,
      completed_at TEXT,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS guessing_games (
      id TEXT PRIMARY KEY,
      owner_key TEXT NOT NULL,
      min_val INTEGER NOT NULL,
      max_val INTEGER NOT NULL,
      target INTEGER NOT NULL,
      attempts INTEGER NOT NULL DEFAULT 0,
      guesses_json TEXT NOT NULL DEFAULT '[]',
      solved INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      solved_at TEXT
    );

    CREATE TABLE IF NOT EXISTS text_reports (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      filename TEXT NOT NULL,
      line_count INTEGER NOT NULL,
      word_count INTEGER NOT NULL,
      char_count INTEGER NOT NULL,
      char_no_spaces INTEGER NOT NULL,
      top_words_json TEXT NOT NULL,
      created_at TEXT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS bank_accounts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      account_number TEXT NOT NULL UNIQUE,
      holder_name TEXT NOT NULL,
      account_type TEXT NOT NULL,
      balance_cents INTEGER NOT NULL,
      min_balance_cents INTEGER NOT NULL DEFAULT 0,
      overdraft_limit_cents INTEGER NOT NULL DEFAULT 0,
      interest_rate_bps INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS bank_transactions (
      id TEXT PRIMARY KEY,
      account_id INTEGER NOT NULL,
      type TEXT NOT NULL,
      amount_cents INTEGER NOT NULL,
      balance_after_cents INTEGER NOT NULL,
      note TEXT NOT NULL,
      created_at TEXT NOT NULL,
      FOREIGN KEY (account_id) REFERENCES bank_accounts(id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_todos_user ON todos(user_id, created_at DESC);
    CREATE INDEX IF NOT EXISTS idx_bank_accounts_user ON bank_accounts(user_id);
    CREATE INDEX IF NOT EXISTS idx_bank_tx_account ON bank_transactions(account_id, created_at DESC);
  `);

  return db;
}

module.exports = { initializeDatabase };
