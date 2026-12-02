package com.saiket.analyzer;

import java.io.IOException;
import java.nio.file.Path;
import java.util.Scanner;

/**
 * Interactive CLI entry point for Task 5: Text File Analyzer.
 */
public class TextAnalyzerApp {

    public static void main(String[] args) {
        TextFileAnalyzer analyzer = new TextFileAnalyzer();
        try (Scanner scanner = new Scanner(System.in)) {
            System.out.println("=== SaiKet Systems — Text File Analyzer (Task 5) ===");
            System.out.print("Enter path to text file (e.g., sample.txt): ");
            Path path = Path.of(scanner.nextLine().trim());

            try {
                AnalysisReport report = analyzer.analyzeFile(path);
                System.out.println("\n--- Document Summary ---");
                System.out.println("Lines: " + report.lineCount());
                System.out.println("Words: " + report.wordCount());
                System.out.println("Characters (with newlines): " + report.characterCount());
                System.out.println("Characters (no spaces): " + report.characterCountWithoutSpaces());
                System.out.println("Top words: " + report.topWordFrequencies());

                System.out.print("\nEnter a word to search (or leave blank to exit): ");
                String query = scanner.nextLine().trim();
                if (!query.isEmpty()) {
                    System.out.print("Case-sensitive? (y/n): ");
                    boolean caseSensitive = scanner.nextLine().trim().equalsIgnoreCase("y");
                    WordSearchResult result = analyzer.searchWordInFile(path, query, caseSensitive);
                    System.out.printf("Found %d occurrence(s) of '%s':%n", result.totalOccurrences(), result.query());
                    for (WordSearchResult.LineMatch match : result.matches()) {
                        System.out.printf("  Line %d (%d hit[s]): %s%n",
                                match.lineNumber(), match.occurrencesInLine(), match.lineText());
                    }
                }
            } catch (IOException | IllegalArgumentException ex) {
                System.out.println("Analyzer Error: " + ex.getMessage());
            }
        }
    }
}
