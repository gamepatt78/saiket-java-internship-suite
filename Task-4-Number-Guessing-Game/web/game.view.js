import { apiFetch, escapeHtml, formatDateTime, setAlert } from '/shared.js';

export async function mount(container) {
  let activeGame = null;

  container.innerHTML = `
    <div class="page-header">
      <div>
        <p class="page-kicker">Task 04 · Random State &amp; Control Loops</p>
        <h1 class="page-title">Number Guessing Game</h1>
        <p class="page-desc">Guess the server-generated secret integer with real-time high/low feedback and attempt tracking.</p>
      </div>
      <span class="badge">Task-4-Number-Guessing-Game</span>
    </div>

    <div class="split-layout">
      <section class="panel" aria-label="Game Arena">
        <div class="panel-header">
          <h2 class="panel-title">Active Round</h2>
          <span class="badge badge-accent" id="game-range-badge">Not started</span>
        </div>

        <div class="form-row mb-md">
          <div class="form-group">
            <label for="game-difficulty">Difficulty Tier</label>
            <select id="game-difficulty">
              <option value="EASY">Easy (1 – 50)</option>
              <option value="STANDARD" selected>Standard (1 – 100)</option>
              <option value="HARD">Hard (1 – 500)</option>
            </select>
          </div>
          <div class="form-group form-group-end">
            <button id="game-start-btn" class="btn btn-secondary mt-auto" type="button">
              Start New Round
            </button>
          </div>
        </div>

        <form id="game-guess-form" class="stack-form">
          <div class="form-group">
            <label for="game-guess-input">Your Guess</label>
            <div class="inline-actions">
              <input id="game-guess-input" class="flex-1" type="number" step="1" required placeholder="Enter a whole number">
              <button id="game-guess-btn" class="btn btn-primary" type="submit" disabled>Submit Guess</button>
            </div>
          </div>
          <div id="game-alert" class="alert" hidden role="alert"></div>
        </form>

        <div class="stat-grid mt-lg">
          <div class="stat-tile">
            <div class="readout-label">Attempts</div>
            <div class="stat-num" id="game-attempts">0</div>
          </div>
          <div class="stat-tile">
            <div class="readout-label">Latest Hint</div>
            <div class="stat-num stat-num-sm" id="game-hint">—</div>
          </div>
        </div>

        <div class="mt-md">
          <p class="readout-label mb-sm">Guess Log</p>
          <div id="game-guesses" class="inline-actions">
            <span class="muted-label">No guesses submitted yet.</span>
          </div>
        </div>
      </section>

      <section class="panel" aria-label="Scoreboard">
        <div class="panel-header">
          <h2 class="panel-title">Session Record</h2>
        </div>

        <div class="stat-grid mb-md">
          <div class="stat-tile">
            <div class="readout-label">Rounds Won</div>
            <div class="stat-num" id="stat-wins">0</div>
          </div>
          <div class="stat-tile">
            <div class="readout-label">Best Score</div>
            <div class="stat-num" id="stat-best">—</div>
          </div>
        </div>

        <div id="game-history-list" class="list-rows">
          <div class="loading-state">Loading stats…</div>
        </div>
      </section>
    </div>
  `;

  const difficultySelect = container.querySelector('#game-difficulty');
  const startBtn = container.querySelector('#game-start-btn');
  const rangeBadge = container.querySelector('#game-range-badge');
  const guessForm = container.querySelector('#game-guess-form');
  const guessInput = container.querySelector('#game-guess-input');
  const guessBtn = container.querySelector('#game-guess-btn');
  const alertEl = container.querySelector('#game-alert');
  const attemptsEl = container.querySelector('#game-attempts');
  const hintEl = container.querySelector('#game-hint');
  const guessesEl = container.querySelector('#game-guesses');
  const historyList = container.querySelector('#game-history-list');

  function renderGuesses(guesses) {
    if (!guesses || guesses.length === 0) {
      guessesEl.innerHTML = `<span class="muted-label">No guesses submitted yet.</span>`;
      return;
    }
    const badgeMap = {
      TOO_LOW: { cls: 'badge-accent', label: '↑ Low' },
      TOO_HIGH: { cls: 'badge-warning', label: '↓ High' },
      CORRECT: { cls: 'badge-success', label: '✓ Exact' },
    };
    guessesEl.innerHTML = guesses
      .map((g) => {
        const meta = badgeMap[g.outcome] || { cls: '', label: g.outcome };
        return `<span class="badge ${meta.cls}">${escapeHtml(g.guess)} · ${meta.label}</span>`;
      })
      .join('');
  }

  async function loadStats() {
    try {
      const stats = await apiFetch('/api/tasks/game/stats');
      container.querySelector('#stat-wins').textContent = String(stats.gamesWon);
      container.querySelector('#stat-best').textContent =
        stats.bestAttempts !== null ? `${stats.bestAttempts} tries` : '—';

      if (stats.recentWins.length === 0) {
        historyList.innerHTML = `<div class="empty-state">Complete a round to record your score.</div>`;
        return;
      }
      historyList.innerHTML = stats.recentWins
        .map(
          (w) => `
          <div class="list-row">
            <div>
              <div class="mono item-title">Range ${w.min}–${w.max} · ${w.attempts} attempts</div>
              <div class="muted-label">${escapeHtml(formatDateTime(w.solvedAt))}</div>
            </div>
            <span class="badge badge-success">Solved</span>
          </div>
        `
        )
        .join('');
    } catch (err) {
      historyList.innerHTML = `<div class="alert alert-error">${escapeHtml(err.message)}</div>`;
    }
  }

  async function startNewRound() {
    setAlert(alertEl, '', '');
    startBtn.disabled = true;
    try {
      const data = await apiFetch('/api/tasks/game/start', {
        method: 'POST',
        body: { difficulty: difficultySelect.value },
      });
      activeGame = data.game;
      rangeBadge.textContent = `Range ${activeGame.min} – ${activeGame.max}`;
      guessInput.min = String(activeGame.min);
      guessInput.max = String(activeGame.max);
      guessInput.value = '';
      guessBtn.disabled = false;
      attemptsEl.textContent = '0';
      hintEl.textContent = 'Make a guess';
      renderGuesses([]);
      guessInput.focus();
    } catch (err) {
      setAlert(alertEl, 'error', err.message);
    } finally {
      startBtn.disabled = false;
    }
  }

  startBtn.addEventListener('click', () => {
    void startNewRound();
  });

  guessForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!activeGame) return;
    setAlert(alertEl, '', '');
    guessBtn.disabled = true;

    try {
      const data = await apiFetch(`/api/tasks/game/${activeGame.id}/guess`, {
        method: 'POST',
        body: { guess: Number(guessInput.value) },
      });
      activeGame.attempts = data.attempts;
      activeGame.guesses = data.guesses;
      activeGame.solved = data.solved;

      attemptsEl.textContent = String(data.attempts);
      renderGuesses(data.guesses);

      if (data.outcome === 'TOO_LOW') {
        hintEl.textContent = 'Too low — aim higher';
        guessBtn.disabled = false;
        guessInput.select();
      } else if (data.outcome === 'TOO_HIGH') {
        hintEl.textContent = 'Too high — aim lower';
        guessBtn.disabled = false;
        guessInput.select();
      } else {
        hintEl.textContent = `Solved (${data.target})`;
        setAlert(
          alertEl,
          'success',
          `Correct! You found ${data.target} in ${data.attempts} attempt${data.attempts === 1 ? '' : 's'}.`
        );
        await loadStats();
      }
    } catch (err) {
      setAlert(alertEl, 'error', err.message);
      if (!activeGame.solved) {
        guessBtn.disabled = false;
      }
    }
  });

  await Promise.all([loadStats(), startNewRound()]);
}
