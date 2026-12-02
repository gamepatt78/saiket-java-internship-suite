'use strict';

function escapeRegExp(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function analyzeTextContent(text, query = '', caseSensitive = false) {
  const normalized = text.replace(/\r\n/g, '\n');
  const lines = normalized === '' ? [] : normalized.split('\n');
  const lineCount = lines.length;
  const characterCount = normalized.length;
  let characterCountWithoutSpaces = 0;
  for (let i = 0; i < normalized.length; i += 1) {
    if (!/\s/.test(normalized[i])) {
      characterCountWithoutSpaces += 1;
    }
  }

  const wordRegex = /[\p{L}\p{N}']+/gu;
  const freqMap = new Map();
  let wordCount = 0;
  let match;
  while ((match = wordRegex.exec(normalized)) !== null) {
    wordCount += 1;
    const token = match[0].toLowerCase();
    freqMap.set(token, (freqMap.get(token) || 0) + 1);
  }

  const topWords = Array.from(freqMap.entries())
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, 10)
    .map(([word, count]) => ({ word, count }));

  const paragraphCount = normalized.trim()
    ? normalized.trim().split(/\n\s*\n/).length
    : 0;

  let searchResult = null;
  const trimmedQuery = typeof query === 'string' ? query.trim() : '';
  if (trimmedQuery) {
    const flags = caseSensitive ? 'g' : 'gi';
    const pattern = new RegExp(`\\b${escapeRegExp(trimmedQuery)}\\b`, flags);
    const matches = [];
    let totalOccurrences = 0;

    lines.forEach((lineText, idx) => {
      const hits = lineText.match(pattern);
      if (hits && hits.length > 0) {
        totalOccurrences += hits.length;
        matches.push({
          lineNumber: idx + 1,
          occurrences: hits.length,
          lineText,
        });
      }
    });

    searchResult = {
      query: trimmedQuery,
      caseSensitive: Boolean(caseSensitive),
      totalOccurrences,
      matches,
    };
  }

  return {
    lineCount,
    wordCount,
    characterCount,
    characterCountWithoutSpaces,
    paragraphCount,
    estimatedReadingSeconds: wordCount === 0 ? 0 : Math.max(1, Math.ceil((wordCount / 200) * 60)),
    topWords,
    searchResult,
  };
}

function createAnalyzerService({ db, auth, AppError }) {
  return {
    async handle(req, res, pathname, readJsonBody, sendJson) {
      if (req.method === 'POST' && pathname === '/api/tasks/analyzer/analyze') {
        const body = await readJsonBody(req);
        if (typeof body.content !== 'string' || body.content.length === 0) {
          throw new AppError(400, 'Text content is required for analysis.', 'VALIDATION_ERROR');
        }
        if (body.content.length > 400000) {
          throw new AppError(400, 'Text content exceeds 400,000 character limit.', 'PAYLOAD_TOO_LARGE');
        }

        const filename =
          typeof body.filename === 'string' && body.filename.trim()
            ? body.filename.trim().slice(0, 120)
            : 'pasted-text.txt';

        const analysis = analyzeTextContent(body.content, body.query || '', Boolean(body.caseSensitive));
        const user = auth.getAuthenticatedUser(req);
        let savedReport = null;

        if (body.saveReport) {
          if (!user) {
            throw new AppError(401, 'Sign in to save analysis reports to your workspace.', 'UNAUTHORIZED');
          }
          const createdAt = new Date().toISOString();
          const info = db
            .prepare(
              `INSERT INTO text_reports (user_id, filename, line_count, word_count, char_count, char_no_spaces, top_words_json, created_at)
               VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
            )
            .run(
              user.id,
              filename,
              analysis.lineCount,
              analysis.wordCount,
              analysis.characterCount,
              analysis.characterCountWithoutSpaces,
              JSON.stringify(analysis.topWords),
              createdAt
            );
          savedReport = {
            id: Number(info.lastInsertRowid),
            filename,
            createdAt,
          };
        }

        sendJson(res, 200, { filename, ...analysis, savedReport });
        return true;
      }

      if (req.method === 'GET' && pathname === '/api/tasks/analyzer/reports') {
        const user = auth.requireUser(req);
        const rows = db
          .prepare(
            `SELECT id, filename, line_count AS lineCount, word_count AS wordCount,
                    char_count AS characterCount, char_no_spaces AS characterCountWithoutSpaces,
                    top_words_json AS topWordsJson, created_at AS createdAt
             FROM text_reports
             WHERE user_id = ?
             ORDER BY id DESC
             LIMIT 20`
          )
          .all(user.id);

        const reports = rows.map((r) => ({
          id: r.id,
          filename: r.filename,
          lineCount: r.lineCount,
          wordCount: r.wordCount,
          characterCount: r.characterCount,
          characterCountWithoutSpaces: r.characterCountWithoutSpaces,
          topWords: JSON.parse(r.topWordsJson),
          createdAt: r.createdAt,
        }));
        sendJson(res, 200, { reports });
        return true;
      }

      const deleteMatch = /^\/api\/tasks\/analyzer\/reports\/(\d+)$/.exec(pathname);
      if (req.method === 'DELETE' && deleteMatch) {
        const user = auth.requireUser(req);
        const reportId = Number.parseInt(deleteMatch[1], 10);
        const resDel = db
          .prepare('DELETE FROM text_reports WHERE id = ? AND user_id = ?')
          .run(reportId, user.id);
        if (resDel.changes === 0) {
          throw new AppError(404, 'Saved report not found.', 'NOT_FOUND');
        }
        sendJson(res, 200, { deleted: true, id: reportId });
        return true;
      }

      return false;
    },
  };
}

module.exports = { createAnalyzerService, analyzeTextContent };
