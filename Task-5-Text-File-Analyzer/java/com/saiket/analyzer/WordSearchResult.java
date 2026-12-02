package com.saiket.analyzer;

import java.util.List;

/**
 * Search match details for a query term inside a text document.
 */
public record WordSearchResult(
        String query,
        int totalOccurrences,
        List<LineMatch> matches
) {
    public record LineMatch(int lineNumber, int occurrencesInLine, String lineText) {
    }
}
