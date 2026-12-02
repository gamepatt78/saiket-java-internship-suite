# Task 1: Calculator Application

Arithmetic engine supporting addition, subtraction, multiplication, division, modulo, exponentiation, and square root with explicit exception handling for division by zero and invalid inputs.

## Structure
- `java/com/saiket/calculator/` — Java domain engine (`Calculator`), custom exceptions (`DivisionByZeroException`, `InvalidOperationException`), interactive CLI (`CalculatorApp`), and tests (`CalculatorTest`).
- `web/calculator.service.js` — REST API handler (`/api/tasks/calculator/*`).
- `web/calculator.view.js` — Lazy-loaded frontend workbench module.

## Compile & Run Java CLI (JDK 17+)
```bash
javac -d out java/com/saiket/calculator/*.java
java -cp out com.saiket.calculator.CalculatorTest
java -cp out com.saiket.calculator.CalculatorApp
```
