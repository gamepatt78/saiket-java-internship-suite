import { apiFetch, escapeHtml, formatDateTime, setAlert } from '/shared.js';

export async function mount(container, ctx) {
  let selectedOp = '+';

  container.innerHTML = `
    <div class="page-header">
      <div>
        <p class="page-kicker">Task 01 · Core Logic &amp; Exception Handling</p>
        <h1 class="page-title">Precision Calculator</h1>
        <p class="page-desc">Perform validated arithmetic operations with explicit division-by-zero and overflow checks.</p>
      </div>
      <span class="badge">Task-1-Calculator-Application</span>
    </div>

    <div class="split-layout">
      <section class="panel" aria-label="Calculator Input">
        <div class="panel-header">
          <h2 class="panel-title">Operation Workbench</h2>
          <span class="muted-label mono">Java + REST API</span>
        </div>

        <form id="calc-form" class="stack-form">
          <div class="form-group">
            <label>Select Operation</label>
            <div class="calc-op-grid" role="group" aria-label="Arithmetic operator">
              <button type="button" class="op-btn active" data-op="+">+</button>
              <button type="button" class="op-btn" data-op="-">−</button>
              <button type="button" class="op-btn" data-op="*">×</button>
              <button type="button" class="op-btn" data-op="/">÷</button>
              <button type="button" class="op-btn" data-op="%">%</button>
              <button type="button" class="op-btn" data-op="^">xʸ</button>
              <button type="button" class="op-btn" data-op="sqrt">√x</button>
            </div>
          </div>

          <div class="form-row">
            <div class="form-group">
              <label for="calc-a">First Number</label>
              <input id="calc-a" name="a" type="number" step="any" required placeholder="e.g. 42">
            </div>
            <div class="form-group" id="calc-b-wrap">
              <label for="calc-b">Second Number</label>
              <input id="calc-b" name="b" type="number" step="any" required placeholder="e.g. 7">
            </div>
          </div>

          <div id="calc-alert" class="alert" hidden role="alert"></div>

          <div class="inline-actions">
            <button id="calc-submit" class="btn btn-primary" type="submit">Calculate</button>
            <button id="calc-reset" class="btn btn-secondary" type="button">Reset</button>
          </div>
        </form>

        <div class="readout-box mt-lg" aria-live="polite">
          <div class="readout-label" id="calc-expr-label">Result</div>
          <div class="readout-value" id="calc-result-val">—</div>
        </div>
      </section>

      <section class="panel" aria-label="Calculation History">
        <div class="panel-header">
          <h2 class="panel-title">Session History</h2>
          <button id="calc-clear-btn" class="btn btn-ghost btn-sm" type="button" hidden>Clear</button>
        </div>
        <div id="calc-history-list" class="list-rows">
          <div class="loading-state">Loading history…</div>
        </div>
      </section>
    </div>
  `;

  const opButtons = container.querySelectorAll('.op-btn');
  const bWrap = container.querySelector('#calc-b-wrap');
  const bInput = container.querySelector('#calc-b');
  const aInput = container.querySelector('#calc-a');
  const form = container.querySelector('#calc-form');
  const alertEl = container.querySelector('#calc-alert');
  const submitBtn = container.querySelector('#calc-submit');
  const exprLabel = container.querySelector('#calc-expr-label');
  const resultVal = container.querySelector('#calc-result-val');
  const historyList = container.querySelector('#calc-history-list');
  const clearBtn = container.querySelector('#calc-clear-btn');

  opButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      selectedOp = btn.dataset.op;
      opButtons.forEach((b) => b.classList.toggle('active', b === btn));
      const isUnary = selectedOp === 'sqrt';
      bWrap.hidden = isUnary;
      bInput.required = !isUnary;
      setAlert(alertEl, '', '');
    });
  });

  container.querySelector('#calc-reset').addEventListener('click', () => {
    form.reset();
    exprLabel.textContent = 'Result';
    resultVal.textContent = '—';
    setAlert(alertEl, '', '');
  });

  async function loadHistory() {
    try {
      const data = await apiFetch('/api/tasks/calculator/history');
      if (!data.persisted) {
        clearBtn.hidden = true;
        historyList.innerHTML = `
          <div class="empty-state">
            Sign in to save calculation history across sessions.
          </div>
        `;
        return;
      }
      clearBtn.hidden = data.history.length === 0;
      if (data.history.length === 0) {
        historyList.innerHTML = `<div class="empty-state">No saved calculations yet.</div>`;
        return;
      }
      historyList.innerHTML = data.history
        .map(
          (item) => `
          <div class="list-row">
            <div>
              <div class="mono item-title">${escapeHtml(item.expression)} = ${escapeHtml(item.result)}</div>
              <div class="muted-label">${escapeHtml(formatDateTime(item.createdAt))}</div>
            </div>
          </div>
        `
        )
        .join('');
    } catch (err) {
      historyList.innerHTML = `<div class="alert alert-error">${escapeHtml(err.message)}</div>`;
    }
  }

  clearBtn.addEventListener('click', async () => {
    try {
      await apiFetch('/api/tasks/calculator/history', { method: 'DELETE' });
      await loadHistory();
    } catch (err) {
      setAlert(alertEl, 'error', err.message);
    }
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    setAlert(alertEl, '', '');
    submitBtn.disabled = true;
    submitBtn.textContent = 'Computing…';

    try {
      const payload = {
        operator: selectedOp,
        a: Number(aInput.value),
      };
      if (selectedOp !== 'sqrt') {
        payload.b = Number(bInput.value);
      }
      const data = await apiFetch('/api/tasks/calculator/evaluate', {
        method: 'POST',
        body: payload,
      });
      exprLabel.textContent = data.expression;
      resultVal.textContent = String(data.result);
      if (ctx.getUser()) {
        await loadHistory();
      }
    } catch (err) {
      setAlert(alertEl, 'error', err.message);
      resultVal.textContent = 'Error';
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = 'Calculate';
    }
  });

  await loadHistory();
}
