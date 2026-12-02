package com.saiket.analyzer;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;

/**
 * Self-contained unit test suite for TextFileAnalyzer.
 */
public class TextFileAnalyzerTest {

    public static void main(String[] args) throws IOException {
        TextFileAnalyzer analyzer = new TextFileAnalyzer();
        Path tempFile = Files.createTempFile("saiket-analyzer-test", ".txt");
        try {
            Files.writeString(tempFile, "Java builds reliable systems.\nJava powers cloud services.");

            AnalysisReport report = analyzer.analyzeFile(tempFile);
            if (report.lineCount() != 2 || report.wordCount() != 8) {
                throw new AssertionError("Unexpected counts: " + report);
            }
            if (report.topWordFrequencies().get("java") != 2) {
                throw new AssertionError("Expected frequency of 'java' to be 2");
            }

            WordSearchResult insensitive = analyzer.searchWordInFile(tempFile, "java", false);
            if (insensitive.totalOccurrences() != 2 || insensitive.matches().size() != 2) {
                throw new AssertionError("Unexpected word search result: " + insensitive);
            }

            try {
                analyzer.analyzeFile(Path.of("nonexistent-file-12345.txt"));
                throw new AssertionError("Expected IOException for missing file");
            } catch (IOException expected) {
                // Expected
            }
        } finally {
            Files.deleteIfExists(tempFile);
        }

        System.out.println("All TextFileAnalyzerTest assertions passed.");
    }
}
