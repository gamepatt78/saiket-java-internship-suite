package com.saiket.analyzer;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Core file I/O and string analysis engine for Task 5: Text File Analyzer.
 */
public class TextFileAnalyzer {

    private static final Pattern WORD_PATTERN = Pattern.compile("[\\p{L}\\p{N}']+");

    public AnalysisReport analyzeFile(Path filePath) throws IOException {
        validateReadableFile(filePath);
        List<String> lines = Files.readAllLines(filePath, StandardCharsets.UTF_8);
        return analyzeLines(lines);
    }

    public AnalysisReport analyzeText(String text) {
        if (text == null || text.isEmpty()) {
            return new AnalysisReport(0, 0, 0, 0, Map.of());
        }
        String[] split = text.split("\\R", -1);
        return analyzeLines(List.of(split));
    }

    public AnalysisReport analyzeLines(List<String> lines) {
        int lineCount = lines.size();
        int wordCount = 0;
        int charCount = 0;
        int charNoSpaces = 0;
        Map<String, Integer> frequency = new HashMap<>();

        for (int i = 0; i < lines.size(); i++) {
            String line = lines.get(i);
            charCount += line.length();
            if (i < lines.size() - 1) {
                charCount += 1; // newline delimiter
            }

            for (int c = 0; c < line.length(); c++) {
                if (!Character.isWhitespace(line.charAt(c))) {
                    charNoSpaces++;
                }
            }

            Matcher matcher = WORD_PATTERN.matcher(line);
            while (matcher.find()) {
                wordCount++;
                String token = matcher.group().toLowerCase();
                frequency.merge(token, 1, Integer::sum);
            }
        }

        Map<String, Integer> topWords = new LinkedHashMap<>();
        frequency.entrySet().stream()
                .sorted(Map.Entry.<String, Integer>comparingByValue(Comparator.reverseOrder())
                        .thenComparing(Map.Entry.comparingByKey()))
                .limit(10)
                .forEach(entry -> topWords.put(entry.getKey(), entry.getValue()));

        return new AnalysisReport(lineCount, wordCount, charCount, charNoSpaces, topWords);
    }

    public WordSearchResult searchWordInFile(Path filePath, String query, boolean caseSensitive) throws IOException {
        validateReadableFile(filePath);
        List<String> lines = Files.readAllLines(filePath, StandardCharsets.UTF_8);
        return searchWordInLines(lines, query, caseSensitive);
    }

    public WordSearchResult searchWordInLines(List<String> lines, String query, boolean caseSensitive) {
        if (query == null || query.isBlank()) {
            throw new IllegalArgumentException("Search query cannot be empty.");
        }

        int flags = caseSensitive ? 0 : Pattern.CASE_INSENSITIVE | Pattern.UNICODE_CASE;
        Pattern pattern = Pattern.compile("\\b" + Pattern.quote(query.trim()) + "\\b", flags);

        int totalOccurrences = 0;
        List<WordSearchResult.LineMatch> matches = new ArrayList<>();

        for (int i = 0; i < lines.size(); i++) {
            String line = lines.get(i);
            Matcher matcher = pattern.matcher(line);
            int lineHits = 0;
            while (matcher.find()) {
                lineHits++;
            }
            if (lineHits > 0) {
                totalOccurrences += lineHits;
                matches.add(new WordSearchResult.LineMatch(i + 1, lineHits, line));
            }
        }

        return new WordSearchResult(query.trim(), totalOccurrences, matches);
    }

    private void validateReadableFile(Path filePath) throws IOException {
        if (filePath == null || !Files.exists(filePath)) {
            throw new IOException("File does not exist: " + filePath);
        }
        if (!Files.isRegularFile(filePath) || !Files.isReadable(filePath)) {
            throw new IOException("Path is not a readable regular file: " + filePath);
        }
    }
}
