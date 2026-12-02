# Task 5: Text File Analyzer

File I/O and string analysis tool that counts lines, words, characters (with and without spaces), ranks top word frequencies, and performs case-sensitive or case-insensitive word search with line numbers.

## Structure
- `java/com/saiket/analyzer/` — `AnalysisReport`, `WordSearchResult`, `TextFileAnalyzer`, `TextAnalyzerApp`, and `TextFileAnalyzerTest`.
- `sample.txt` — Sample input document for CLI testing.
- `web/analyzer.service.js` — REST API (`/api/tasks/analyzer/*`) with optional saved report persistence.
- `web/analyzer.view.js` — Lazy-loaded frontend analyzer supporting file upload and live search.

## Compile & Run Java CLI (JDK 17+)
```bash
javac -d out java/com/saiket/analyzer/*.java
java -cp out com.saiket.analyzer.TextFileAnalyzerTest
java -cp out com.saiket.analyzer.TextAnalyzerApp
```
