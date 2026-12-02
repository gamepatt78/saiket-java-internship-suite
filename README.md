# Axiom Workbench — SaiKet Systems Java Internship Platform

**Organization:** SaiKet Systems  
**Developer:** Athwin Videsh M  
**Project:** Integrated Internship Task Platform

---

## 1. Project Overview

Axiom Workbench is a modular software suite built for the SaiKet Systems Java Development Internship. It implements all six assigned internship tasks in isolated per-task directories, pairing standalone Java object-oriented CLI applications and test suites with a lightweight, SQLite-backed full-stack web platform.

Each task folder owns its independent Java domain implementation alongside its REST service handler and lazy-loaded frontend view module, unified by a zero-dependency Node.js server and responsive light-theme web workspace.

---

## 2. Implemented Tasks

### Task 1: Calculator Application
- **Directory:** `Task-1-Calculator-Application/`
- **Functionality:** Evaluates binary arithmetic operations (`+`, `-`, `*`, `/`, `%`, `^`) and unary square root (`sqrt`) with finite-number checks, explicit division-by-zero and negative-root error handling, and session calculation history.
- **Technical Implementation:**
  - **Java:** `Calculator` core engine, custom `DivisionByZeroException` and `InvalidOperationException`, interactive `Scanner` menu in `CalculatorApp`, and `CalculatorTest`.
  - **Web:** `calculator.service.js` (`/api/tasks/calculator/evaluate`, `/history`) and lazy-loaded `calculator.view.js` with optional SQLite history persistence for authenticated users.

### Task 2: Temperature Converter
- **Directory:** `Task-2-Temperature-Converter/`
- **Functionality:** Converts temperatures bi-directionally across Celsius, Fahrenheit, and Kelvin, displaying the conversion formula and simultaneous three-scale equivalents while rejecting values below physical absolute zero (`-273.15 °C`).
- **Technical Implementation:**
  - **Java:** `TemperatureScale` enum, `InvalidTemperatureException`, `TemperatureConverter`, interactive CLI `TemperatureConverterApp`, and `TemperatureConverterTest`.
  - **Web:** `temperature.service.js` (`/api/tasks/temperature/convert`, `/history`) and `temperature.view.js` with scale swapping and persistent conversion logs.

### Task 3: To-Do List Application
- **Directory:** `Task-3-To-Do-List-Application/`
- **Functionality:** Authenticated task management supporting creation, priority levels (`LOW`, `MEDIUM`, `HIGH`), optional due dates, status toggling (`PENDING` / `COMPLETED`), status filtering, keyword search, and summary counts.
- **Technical Implementation:**
  - **Java:** `TaskItem` entity, `TaskPriority` and `TaskStatus` enums, `TaskManager` list controller, `TaskNotFoundException`, `TodoApp`, and `TaskManagerTest`.
  - **Web:** Authenticated `todo.service.js` (`GET/POST /api/tasks/todos`, `PATCH/DELETE /api/tasks/todos/:id`) enforcing per-user ownership in SQLite and `todo.view.js`.

### Task 4: Number Guessing Game
- **Directory:** `Task-4-Number-Guessing-Game/`
- **Functionality:** Multi-round guessing game across three difficulty tiers (`Easy: 1–50`, `Standard: 1–100`, `Hard: 1–500`) with range validation, high/low feedback, guess history logs, and win/best-attempt tracking.
- **Technical Implementation:**
  - **Java:** `NumberGuessingGame` state engine, `GuessOutcome` enum (`TOO_LOW`, `TOO_HIGH`, `CORRECT`), `GuessingGameApp`, and `NumberGuessingGameTest`.
  - **Web:** `game.service.js` (`/api/tasks/game/start`, `/:id/guess`, `/stats`) storing secret targets server-side in SQLite (`guessing_games`) so targets are never exposed to the client until solved, paired with `game.view.js`.

### Task 5: Text File Analyzer
- **Directory:** `Task-5-Text-File-Analyzer/`
- **Functionality:** Analyzes uploaded text files (`.txt`, `.md`, `.csv`, `.log`, `.java`) or pasted text to compute line, word, character, and non-whitespace counts, rank the top 10 word frequencies, and run case-sensitive or case-insensitive word searches with line numbers and hit counts.
- **Technical Implementation:**
  - **Java:** `TextFileAnalyzer` using `java.nio.file.Files` and regex tokenization, immutable `AnalysisReport` and `WordSearchResult` records, `TextAnalyzerApp`, `sample.txt`, and `TextFileAnalyzerTest`.
  - **Web:** `analyzer.service.js` (`/api/tasks/analyzer/analyze`, `/reports`, `/reports/:id`) with SQLite persistence for saved reports and `analyzer.view.js`.

### Task 6: Basic Banking System
- **Directory:** `Task-6-Basic-Banking-System/`
- **Functionality:** Supports opening `SAVINGS` (minimum-balance enforcement and 4.00% APY monthly interest accrual) and `CHECKING` (configurable overdraft limit) accounts, deposits, withdrawals, atomic transfers between accounts, and full transaction ledger inspection.
- **Technical Implementation:**
  - **Java:** Abstract `BankAccount` base class extended by `SavingsAccount` and `CheckingAccount`, `BankingService` registry, `Transaction` record, `InsufficientFundsException`, `InvalidAmountException`, `AccountNotFoundException`, `BankingApp`, and `BankingSystemTest`.
  - **Web:** Authenticated `banking.service.js` (`/api/tasks/banking/accounts`, `/deposit`, `/withdraw`, `/transfer`, `/accounts/:accountNumber/transactions`, `/interest`) executing integer-cent (`balance_cents`) updates inside SQLite `BEGIN IMMEDIATE ... COMMIT` transactions, paired with `banking.view.js`.

---

## 3. Technology Stack

- **Programming Languages:** Java (JDK 17+ / 21 standard library), JavaScript (Node.js CommonJS on server; ES Modules in browser), HTML5, CSS3
- **Frontend:** Semantic HTML5, modular CSS3 design tokens and responsive grid layouts, Vanilla ES Modules with dynamic `import()` lazy loading, shared client fetch/escaping utilities (`web-platform/public/shared.js`)
- **Backend:** Node.js `v24.19.0` built-in `node:http`, `node:crypto`, `node:path`, `node:fs`, and `node:url` (zero third-party runtime dependencies)
- **Database:** Embedded SQLite via Node.js native `node:sqlite` (`DatabaseSync`) with `WAL` journal mode and `PRAGMA foreign_keys = ON`
- **Testing:** Node.js native test runner (`node:test` and `node:assert/strict`), plus standalone Java assertion test classes (`*Test.java`)
- **Deployment:** Docker (`Dockerfile` based on `node:24-alpine`) and Render Blueprint (`render.yaml`)

---

## 4. Key Features

- **Responsive Web Interface:** Collapsible navigation drawer for mobile viewports (`<= 820px`), single-column stacking for tablets and narrow screens, and horizontally scrollable ledger tables.
- **Integrated Task Modules:** All six modules are accessible from a single navigation shell while retaining modular backend services and lazy-loaded view scripts inside their own task folders.
- **Authentication and Authorization:** User registration and login using per-user 16-byte salted `crypto.scryptSync` password hashes, `crypto.timingSafeEqual` verification, HMAC-SHA256 hashed session tokens stored in SQLite, `HttpOnly; SameSite=Lax` cookies, and user-ownership enforcement on To-Do items, saved Text Reports, and Bank Accounts.
- **Data Management:** Relational schema across nine SQLite tables (`users`, `sessions`, `calculator_history`, `temperature_history`, `todos`, `guessing_games`, `text_reports`, `bank_accounts`, `bank_transactions`) with atomic financial transactions in integer cents.
- **Input Validation & Security Headers:** Strict JSON payload parsing with 1 MB body caps, domain validation (`DIVISION_BY_ZERO`, `BELOW_ABSOLUTE_ZERO`, `INSUFFICIENT_FUNDS`), HTML escaping on rendered content, path-traversal protection for static assets, and Content Security Policy (`style-src 'self' https://fonts.googleapis.com`, `object-src 'none'`, `frame-ancestors 'none'`).
- **Error Handling:** Centralized `AppError` mapping to structured JSON error payloads (`400`, `401`, `404`, `409`, `413`, `500`) and accessible inline alert banners in every module.
- **Automated Testing:** Full-stack integration test suite covering health checks, auth boundaries, cross-user isolation, and all six task APIs against an isolated in-memory SQLite database.
- **Modular Architecture:** Dependency-injected service factories in each `Task-*` directory wired into the shared server router (`web-platform/src/app.js`).

---

## 5. System Architecture

The unified web server (`web-platform/server.js`) initializes configuration, SQLite schema, and authentication, then routes `/api/tasks/*` requests to the six task service modules and serves lazy-loaded `*.view.js` modules over `/modules/task-1/` through `/modules/task-6/`. Standalone Java packages reside in each task folder's `java/` directory with matching domain models and CLI runners.

```mermaid
flowchart LR
    Browser["Browser Client (index.html + app.js + shared.js)"]
    LazyViews["Lazy-Loaded ES Views (Task-1..6/web/*.view.js)"]
    Server["Node.js HTTP Server (web-platform/src/app.js)"]
    Auth["Auth & Session Service (scryptSync + HMAC-SHA256)"]
    Services["Task Service Modules (Task-1..6/web/*.service.js)"]
    SQLite[("SQLite Database (node:sqlite WAL)")]
    JavaCLI["Standalone Java 17+ CLI & Tests (Task-1..6/java/)"]

    Browser -->|Dynamic import| LazyViews
    Browser -->|REST JSON + HttpOnly Cookie| Server
    Server --> Auth
    Server --> Services
    Auth --> SQLite
    Services --> SQLite
    JavaCLI -.->|Shared Domain Semantics| Services
```

---

## 6. Project Structure

```text
saiket-java-internship-suite/
├── Task-1-Calculator-Application/
│   ├── java/com/saiket/calculator/     # Calculator, CalculatorApp, CalculatorTest, exceptions
│   ├── web/                            # calculator.service.js, calculator.view.js
│   └── README.md
├── Task-2-Temperature-Converter/
│   ├── java/com/saiket/temperature/    # TemperatureConverter, TemperatureScale, App, Test
│   ├── web/                            # temperature.service.js, temperature.view.js
│   └── README.md
├── Task-3-To-Do-List-Application/
│   ├── java/com/saiket/todo/           # TaskItem, TaskManager, TodoApp, TaskManagerTest
│   ├── web/                            # todo.service.js, todo.view.js
│   └── README.md
├── Task-4-Number-Guessing-Game/
│   ├── java/com/saiket/game/           # NumberGuessingGame, GuessOutcome, GuessingGameApp, Test
│   ├── web/                            # game.service.js, game.view.js
│   └── README.md
├── Task-5-Text-File-Analyzer/
│   ├── java/com/saiket/analyzer/       # TextFileAnalyzer, AnalysisReport, WordSearchResult, App, Test
│   ├── web/                            # analyzer.service.js, analyzer.view.js
│   ├── sample.txt
│   └── README.md
├── Task-6-Basic-Banking-System/
│   ├── java/com/saiket/banking/        # BankAccount, SavingsAccount, CheckingAccount, BankingService, App, Test
│   ├── web/                            # banking.service.js, banking.view.js
│   └── README.md
├── web-platform/
│   ├── public/                         # index.html, styles.css, app.js, shared.js, favicon.svg
│   ├── src/                            # config.js, db.js, auth.js, http-utils.js, app.js
│   ├── tests/api.test.js               # Full-stack integration test suite (node:test)
│   ├── .env.example
│   ├── package.json
│   └── server.js
├── Screenshots/                        # Application screenshots (desktop, tablet, mobile)
├── Dockerfile
├── render.yaml
├── package.json
├── .gitignore
└── README.md
```

---

## 7. Installation and Setup

### Prerequisites
- **Node.js `>= 22.13.0`** (verified with Node `v24.19.0` for `node:sqlite` support)
- **JDK 17 or 21** (required only if compiling and running the standalone Java CLI applications)

### Repository Cloning
```bash
git clone https://github.com/gamepatt78/saiket-java-internship-suite.git
cd saiket-java-internship-suite
```

### Dependency Installation
This project uses built-in Node.js modules and standard Java APIs with zero external npm or Maven dependencies.

### Environment Configuration
Create a `.env` file from the example template inside `web-platform/`:
```bash
cp web-platform/.env.example web-platform/.env
```
Update `SESSION_SECRET` with a secure random hex value before production use:
```env
PORT=3000
HOST=127.0.0.1
NODE_ENV=development
DB_PATH=./data/axiom-workbench.sqlite
SESSION_SECRET=replace-with-a-64-char-random-hex-secret
```

### Application Startup
```bash
npm start
```
The server starts at `http://127.0.0.1:3000` (health endpoint: `GET /api/health`).

### Standalone Java Application Execution
Each task folder can be compiled and executed independently with `javac` and `java` (JDK 17+):

```bash
# Task 1: Calculator Application
cd Task-1-Calculator-Application
javac -d out java/com/saiket/calculator/*.java
java -cp out com.saiket.calculator.CalculatorTest
java -cp out com.saiket.calculator.CalculatorApp

# Task 2: Temperature Converter
cd ../Task-2-Temperature-Converter
javac -d out java/com/saiket/temperature/*.java
java -cp out com.saiket.temperature.TemperatureConverterTest
java -cp out com.saiket.temperature.TemperatureConverterApp

# Task 3: To-Do List Application
cd ../Task-3-To-Do-List-Application
javac -d out java/com/saiket/todo/*.java
java -cp out com.saiket.todo.TaskManagerTest
java -cp out com.saiket.todo.TodoApp

# Task 4: Number Guessing Game
cd ../Task-4-Number-Guessing-Game
javac -d out java/com/saiket/game/*.java
java -cp out com.saiket.game.NumberGuessingGameTest
java -cp out com.saiket.game.GuessingGameApp

# Task 5: Text File Analyzer
cd ../Task-5-Text-File-Analyzer
javac -d out java/com/saiket/analyzer/*.java
java -cp out com.saiket.analyzer.TextFileAnalyzerTest
java -cp out com.saiket.analyzer.TextAnalyzerApp

# Task 6: Basic Banking System
cd ../Task-6-Basic-Banking-System
javac -d out java/com/saiket/banking/*.java
java -cp out com.saiket.banking.BankingSystemTest
java -cp out com.saiket.banking.BankingApp
```

---

## 8. Application Screenshots

### Desktop Views (`1280x800`)

**Workspace Overview**
![Workspace Overview](Screenshots/01_overview.png)

**Task 1 — Precision Calculator**
![Task 1 Calculator](Screenshots/02_task1_calculator.png)

**Task 2 — Temperature Converter**
![Task 2 Temperature Converter](Screenshots/03_task2_temperature.png)

**Task 3 — To-Do Ledger**
![Task 3 To-Do Ledger](Screenshots/04_task3_todo_ledger.png)

**Task 4 — Number Guessing Game**
![Task 4 Number Guessing Game](Screenshots/05_task4_number_guessing_game.png)

**Task 5 — Text File Analyzer**
![Task 5 Text File Analyzer](Screenshots/06_task5_text_file_analyzer.png)

**Task 6 — Basic Banking System**
![Task 6 Basic Banking System](Screenshots/07_task6_banking_system.png)

### Responsive Layouts (`768x1024` Tablet & `375x812` Mobile)

**Tablet Layout (`768x1024`)**
![Tablet Layout](Screenshots/08_tablet_layout.png)

**Mobile Layout (`375x812`)**
![Mobile Layout](Screenshots/09_mobile_layout.png)

---

## 9. Testing and Quality Assurance

### Verified Automated Integration Tests
Run the full-stack integration suite using:
```bash
npm test
```
Latest verified run (`node --test web-platform/tests/*.test.js` against an in-memory SQLite database):
- **Passed:** 9/9 test cases (0 failed, 0 skipped, ~571 ms duration)
- **Covered Suites:**
  - Health check, static shell serving, lazy module loading, and service-file path isolation (`404` on `.service.js`)
  - User registration, duplicate email rejection (`409`), invalid credential rejection (`401`), and unauthorized access gates (`401`)
  - Task 1 arithmetic operations, division-by-zero (`400 DIVISION_BY_ZERO`), negative square root, and history persistence
  - Task 2 scale conversions and physical absolute-zero validation (`400 BELOW_ABSOLUTE_ZERO`)
  - Task 3 To-Do CRUD, filtering, and cross-user isolation (`404` across separate accounts)
  - Task 4 server-side secret target protection, binary-search guessing flow, and session stats
  - Task 5 line/word/character counts, word search matching, and saved report persistence
  - Task 6 Savings minimum balance rules, Checking overdraft limits, atomic transfers, monthly interest accrual, and cross-user isolation

### Browser Verification Summary
- Tested end-to-end in Chromium against `http://127.0.0.1:3000/` across desktop (`1280x800`), tablet (`768x1024`), and mobile (`375x812`) viewports with zero uncaught JavaScript runtime errors and zero unexpected HTTP 4xx/5xx responses.
- Following the screenshot capture pass, additional CSS cascade adjustments (`.list-row-top` / `.list-row-col` ordering, `<560px` mobile topbar badge hiding, and `Cache-Control: no-cache` + `?v=2` module imports) were applied and re-verified with `npm test` (9/9 passing); a second full browser screenshot pass was not re-run after those final CSS rules.

### Unverified Locally
- **Standalone Java CLI Compilation:** `javac` and `java` were not installed on the local development machine during verification, so the `.java` source files and `*Test.java` suites are ready for JDK 17+ compilation but have not been compiled or executed locally.

---

## 10. Deployment

Deployment configurations are included in the repository root:
- **Docker (`Dockerfile`):** Packages Node 24 Alpine with `web-platform/` and all six `Task-*` directories, exposes port `3000` on `0.0.0.0`, and starts `node web-platform/server.js`.
  ```bash
  docker build -t axiom-workbench .
  docker run -p 3000:3000 -e SESSION_SECRET=$(openssl rand -hex 32) -v sks_data:/app/web-platform/data axiom-workbench
  ```
- **Render (`render.yaml`):** Defines a Node web service with health check `/api/health`, `NODE_ENV=production`, and an auto-generated `SESSION_SECRET`. Attach a persistent disk and set `DB_PATH` to a persistent mount path to retain SQLite data across restarts.

*Note: This project has not yet been deployed to a live public hosting environment; therefore, no live deployment URL is listed.*

---

## 11. Developer Information

- **Name:** Athwin Videsh M
- **GitHub:** https://github.com/gamepatt78
- **LinkedIn:** https://linkedin.com/in/athwin-videsh-b40723125

---

## 12. Acknowledgements

Thank you to **SaiKet Systems** for providing the Java Development Internship program and the structured six-task engineering curriculum that guided this project.
