import { apiFetch, escapeHtml, formatDateTime, setAlert } from '/shared.js';

export async function mount(container, ctx) {
  container.innerHTML = `
    <div class="page-header">
      <div>
        <p class="page-kicker">Task 02 · Mathematical Operations</p>
        <h1 class="page-title">Temperature Converter</h1>
        <p class="page-desc">Convert between Celsius, Fahrenheit, and Kelvin with physical absolute-zero validation.</p>
      </div>
      <span class="badge">Task-2-Temperature-Converter</span>
    </div>

    <div class="split-layout">
      <section class="panel" aria-label="Conversion Form">
        <div class="panel-header">
          <h2 class="panel-title">Scale Conversion</h2>
          <button id="temp-swap-btn" class="btn btn-secondary btn-sm" type="button">Swap Scales</button>
        </div>

        <form id="temp-form" class="stack-form">
          <div class="form-group">
            <label for="temp-value">Input Temperature</label>
            <input id="temp-value" type="number" step="any" required placeholder="e.g. 37.5">
          </div>

          <div class="form-row">
            <div class="form-group">
              <label for="temp-from">From Scale</label>
              <select id="temp-from">
                <option value="CELSIUS" selected>Celsius (°C)</option>
                <option value="FAHRENHEIT">Fahrenheit (°F)</option>
                <option value="KELVIN">Kelvin (K)</option>
              </select>
            </div>
            <div class="form-group">
              <label for="temp-to">To Scale</label>
              <select id="temp-to">
                <option value="CELSIUS">Celsius (°C)</option>
                <option value="FAHRENHEIT" selected>Fahrenheit (°F)</option>
                <option value="KELVIN">Kelvin (K)</option>
              </select>
            </div>
          </div>

          <div id="temp-alert" class="alert" hidden role="alert"></div>

          <button id="temp-submit" class="btn btn-primary" type="submit">Convert Temperature</button>
        </form>

        <div class="readout-box mt-lg" aria-live="polite">
          <div class="readout-label" id="temp-formula">Formula: (°C × 9/5) + 32</div>
          <div class="readout-value" id="temp-result">—</div>
        </div>

        <div class="stat-grid mt-md">
          <div class="stat-tile">
            <div class="readout-label">Celsius</div>
            <div class="stat-num" id="eq-c">—</div>
          </div>
          <div class="stat-tile">
            <div class="readout-label">Fahrenheit</div>
            <div class="stat-num" id="eq-f">—</div>
          </div>
          <div class="stat-tile">
            <div class="readout-label">Kelvin</div>
            <div class="stat-num" id="eq-k">—</div>
          </div>
        </div>
      </section>

      <section class="panel" aria-label="Conversion History">
        <div class="panel-header">
          <h2 class="panel-title">Conversion Log</h2>
          <button id="temp-clear-btn" class="btn btn-ghost btn-sm" type="button" hidden>Clear</button>
        </div>
        <div id="temp-history-list" class="list-rows">
          <div class="loading-state">Loading history…</div>
        </div>
      </section>
    </div>
  `;

  const valueInput = container.querySelector('#temp-value');
  const fromSelect = container.querySelector('#temp-from');
  const toSelect = container.querySelector('#temp-to');
  const swapBtn = container.querySelector('#temp-swap-btn');
  const form = container.querySelector('#temp-form');
  const alertEl = container.querySelector('#temp-alert');
  const submitBtn = container.querySelector('#temp-submit');
  const formulaEl = container.querySelector('#temp-formula');
  const resultEl = container.querySelector('#temp-result');
  const eqC = container.querySelector('#eq-c');
  const eqF = container.querySelector('#eq-f');
  const eqK = container.querySelector('#eq-k');
  const historyList = container.querySelector('#temp-history-list');
  const clearBtn = container.querySelector('#temp-clear-btn');

  swapBtn.addEventListener('click', () => {
    const tmp = fromSelect.value;
    fromSelect.value = toSelect.value;
    toSelect.value = tmp;
  });

  async function loadHistory() {
    try {
      const data = await apiFetch('/api/tasks/temperature/history');
      if (!data.persisted) {
        clearBtn.hidden = true;
        historyList.innerHTML = `<div class="empty-state">Sign in to save your temperature conversion history.</div>`;
        return;
      }
      clearBtn.hidden = data.history.length === 0;
      if (data.history.length === 0) {
        historyList.innerHTML = `<div class="empty-state">No conversions recorded yet.</div>`;
        return;
      }
      const sym = { CELSIUS: '°C', FAHRENHEIT: '°F', KELVIN: 'K' };
      historyList.innerHTML = data.history
        .map(
          (row) => `
          <div class="list-row">
            <div>
              <div class="mono item-title">
                ${escapeHtml(row.inputValue)} ${sym[row.fromScale] || ''} → ${escapeHtml(row.outputValue)} ${sym[row.toScale] || ''}
              </div>
              <div class="muted-label">${escapeHtml(formatDateTime(row.createdAt))}</div>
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
      await apiFetch('/api/tasks/temperature/history', { method: 'DELETE' });
      await loadHistory();
    } catch (err) {
      setAlert(alertEl, 'error', err.message);
    }
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    setAlert(alertEl, '', '');
    submitBtn.disabled = true;
    submitBtn.textContent = 'Converting…';

    try {
      const data = await apiFetch('/api/tasks/temperature/convert', {
        method: 'POST',
        body: {
          value: Number(valueInput.value),
          from: fromSelect.value,
          to: toSelect.value,
        },
      });
      formulaEl.textContent = `Formula: ${data.formula}`;
      resultEl.textContent = `${data.outputValue} ${data.toSymbol}`;
      eqC.textContent = `${data.equivalents.celsius} °C`;
      eqF.textContent = `${data.equivalents.fahrenheit} °F`;
      eqK.textContent = `${data.equivalents.kelvin} K`;
      if (ctx.getUser()) {
        await loadHistory();
      }
    } catch (err) {
      setAlert(alertEl, 'error', err.message);
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = 'Convert Temperature';
    }
  });

  await loadHistory();
}
