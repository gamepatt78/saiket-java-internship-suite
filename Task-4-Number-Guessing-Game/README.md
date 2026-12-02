# Task 4: Number Guessing Game

Interactive number-guessing game featuring configurable difficulty tiers (`1–50`, `1–100`, `1–500`), high/low feedback, attempt tracking, and server-side target protection.

## Structure
- `java/com/saiket/game/` — `GuessOutcome`, `NumberGuessingGame`, `GuessingGameApp`, and `NumberGuessingGameTest`.
- `web/game.service.js` — REST API (`/api/tasks/game/*`) storing secret targets server-side in SQLite.
- `web/game.view.js` — Lazy-loaded frontend game arena & scoreboard module.

## Compile & Run Java CLI (JDK 17+)
```bash
javac -d out java/com/saiket/game/*.java
java -cp out com.saiket.game.NumberGuessingGameTest
java -cp out com.saiket.game.GuessingGameApp
```
