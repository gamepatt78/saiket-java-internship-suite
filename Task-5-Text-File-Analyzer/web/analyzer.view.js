import { apiFetch, escapeHtml, formatDateTime, setAlert } from '/shared.js';

export async function mount(container, ctx) {
  let loadedFilename = 'pasted-text.txt';

  container.innerHTML = `
    <div class="page-header">
      <div>
        <p class="page-kicker">Task 05 · File I/O &amp; String Processing</p>
        <h1 class="page-title">Text File Analyzer</h1>
        <p class="page-desc">Upload a text file or paste content to count lines, words, characters, and search for specific terms.</p>
      </div>
      <span class="badge">Task-5-Text-File-Analyzer</span>
    </div>

    <div class="split-layout">
      <section class="panel" aria-label="Text Input and Search">
        <div class="panel-header">
          <h2 class="panel-title">Document Input</h2>
          <span class="muted-label mono" id="analyzer-filename">pasted-text.txt</span>
        </div>

        <form id="analyzer-form" class="stack-form">
          <div class="form-group">
            <label for="analyzer-file">Upload Text File (.txt, .md, .csv, .log, .java)</label>
            <input id="analyzer-file" type="file" accept=".txt,.md,.csv,.log,.java,.js,.json,text/plain">
          </div>

          <div class="form-group">
            <label for="analyzer-content">Document Content</label>
            <textarea id="analyzer-content" required placeholder="Paste or upload text to analyze…"></textarea>
          </div>

          <div class="form-row">
            <div class="form-group">
              <label for="analyzer-query">Search Specific Word (optional)</label>
              <input id="analyzer-query" type="text" placeholder="e.g. Java">
            </div>
            <div class="form-group form-group-end">
              <label class="inline-check">
                <input id="analyzer-case" type="checkbox">
                <span>Case-sensitive search</span>
              </label>
            </div>
          </div>

          <div id="analyzer-alert" class="alert" hidden role="alert"></div>

          <div class="inline-actions">
            <button id="analyzer-run-btn" class="btn btn-primary" type="submit">Analyze Text</button>
            <button id="analyzer-save-btn" class="btn btn-secondary" type="button">Analyze &amp; Save Report</button>
          </div>
        </form>
      </section>

      <section class="panel" aria-label="Analysis Metrics">
        <div class="panel-header">
          <h2 class="panel-title">Analysis Report</h2>
        </div>

        <div class="stat-grid">
          <div class="stat-tile">
            <div class="readout-label">Words</div>
            <div class="stat-num" id="m-words">—</div>
          </div>
          <div class="stat-tile">
            <div class="readout-label">Lines</div>
            <div class="stat-num" id="m-lines">—</div>
          </div>
          <div class="stat-tile">
            <div class="readout-label">Characters</div>
            <div class="stat-num" id="m-chars">—</div>
          </div>
          <div class="stat-tile">
            <div class="readout-label">No Spaces</div>
            <div class="stat-num" id="m-nospaces">—</div>
          </div>
        </div>

        <div id="search-results-box" class="mt-lg" hidden>
          <h3 class="panel-title mb-sm">Word Search Matches</h3>
          <div id="search-summary" class="muted-label mb-sm"></div>
          <div id="search-matches" class="list-rows"></div>
        </div>

        <div class="mt-lg">
          <h3 class="panel-title mb-sm">Top Word Frequencies</h3>
          <div id="freq-list" class="list-rows">
            <div class="empty-state">Run an analysis to view word frequencies.</div>
          </div>
        </div>

        <div class="section-divider">
          <h3 class="panel-title mb-sm">Saved Reports</h3>
          <div id="saved-reports-list" class="list-rows">
            <div class="loading-state">Checking saved reports…</div>
          </div>
        </div>
      </section>
    </div>
  `;

  const fileInput = container.querySelector('#analyzer-file');
  const filenameEl = container.querySelector('#analyzer-filename');
  const contentArea = container.querySelector('#analyzer-content');
  const queryInput = container.querySelector('#analyzer-query');
  const caseInput = container.querySelector('#analyzer-case');
  const form = container.querySelector('#analyzer-form');
  const alertEl = container.querySelector('#analyzer-alert');
  const runBtn = container.querySelector('#analyzer-run-btn');
  const saveBtn = container.querySelector('#analyzer-save-btn');
  const searchBox = container.querySelector('#search-results-box');
  const searchSummary = container.querySelector('#search-summary');
  const searchMatches = container.querySelector('#search-matches');
  const freqList = container.querySelector('#freq-list');
  const savedReportsList = container.querySelector('#saved-reports-list');

  fileInput.addEventListener('change', async () => {
    const file = fileInput.files?.[0];
    if (!file) return;
    if (file.size > 400000) {
      setAlert(alertEl, 'error', 'Selected file exceeds 400 KB size limit.');
      return;
    }
    setAlert(alertEl, '', '');
    loadedFilename = file.name;
    filenameEl.textContent = loadedFilename;
    contentArea.value = await file.text();
  });

  async function loadSavedReports() {
    if (!ctx.getUser()) {
      savedReportsList.innerHTML = `<div class="empty-state">Sign in to save and revisit text analysis reports.</div>`;
      return;
    }
    try {
      const data = await apiFetch('/api/tasks/analyzer/reports');
      if (data.reports.length === 0) {
        savedReportsList.innerHTML = `<div class="empty-state">No saved reports yet.</div>`;
        return;
      }
      savedReportsList.innerHTML = data.reports
        .map(
          (r) => `
          <div class="list-row">
            <div>
              <div class="mono item-title">${escapeHtml(r.filename)}</div>
              <div class="muted-label">${r.wordCount} words · ${r.lineCount} lines · ${escapeHtml(formatDateTime(r.createdAt))}</div>
            </div>
            <button class="btn btn-danger btn-sm del-report-btn" data-id="${r.id}" type="button">Delete</button>
          </div>
        `
        )
        .join('');

      savedReportsList.querySelectorAll('.del-report-btn').forEach((btn) => {
        btn.addEventListener('click', async () => {
          btn.disabled = true;
          await apiFetch(`/api/tasks/analyzer/reports/${btn.dataset.id}`, { method: 'DELETE' });
          await loadSavedReports();
        });
      });
    } catch (err) {
      savedReportsList.innerHTML = `<div class="alert alert-error">${escapeHtml(err.message)}</div>`;
    }
  }

  async function executeAnalysis(saveReport) {
    setAlert(alertEl, '', '');
    if (saveReport && !ctx.getUser()) {
      ctx.openAuthDialog('login');
      return;
    }
    runBtn.disabled = true;
    saveBtn.disabled = true;

    try {
      const data = await apiFetch('/api/tasks/analyzer/analyze', {
        method: 'POST',
        body: {
          filename: loadedFilename,
          content: contentArea.value,
          query: queryInput.value,
          caseSensitive: caseInput.checked,
          saveReport,
        },
      });

      container.querySelector('#m-words').textContent = String(data.wordCount);
      container.querySelector('#m-lines').textContent = String(data.lineCount);
      container.querySelector('#m-chars').textContent = String(data.characterCount);
      container.querySelector('#m-nospaces').textContent = String(data.characterCountWithoutSpaces);

      if (data.topWords.length === 0) {
        freqList.innerHTML = `<div class="empty-state">No alphabetic or numeric words detected.</div>`;
      } else {
        freqList.innerHTML = data.topWords
          .map(
            (w) => `
            <div class="list-row">
              <span class="mono item-title">${escapeHtml(w.word)}</span>
              <span class="badge">${w.count}</span>
            </div>
          `
          )
          .join('');
      }

      if (data.searchResult) {
        searchBox.hidden = false;
        searchSummary.textContent = `Found ${data.searchResult.totalOccurrences} match(es) for "${data.searchResult.query}"`;
        if (data.searchResult.matches.length === 0) {
          searchMatches.innerHTML = `<div class="empty-state">No lines matched "${escapeHtml(data.searchResult.query)}".</div>`;
        } else {
          searchMatches.innerHTML = data.searchResult.matches
            .map(
              (m) => `
              <div class="list-row list-row-col">
                <span class="badge badge-accent">Line ${m.lineNumber} · ${m.occurrences} hit(s)</span>
                <code class="code-snippet">${escapeHtml(m.lineText)}</code>
              </div>
            `
            )
            .join('');
        }
      } else {
        searchBox.hidden = true;
      }

      if (saveReport) {
        setAlert(alertEl, 'success', `Report saved for ${data.filename}.`);
        await loadSavedReports();
      }
    } catch (err) {
      setAlert(alertEl, 'error', err.message);
    } finally {
      runBtn.disabled = false;
      saveBtn.disabled = false;
    }
  }

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    void executeAnalysis(false);
  });

  saveBtn.addEventListener('click', () => {
    void executeAnalysis(true);
  });

  await loadSavedReports();
}
