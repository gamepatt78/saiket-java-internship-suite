export function escapeHtml(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

export async function apiFetch(url, options = {}) {
  const headers = { ...(options.headers || {}) };
  if (options.body !== undefined && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }
  const response = await fetch(url, {
    credentials: 'same-origin',
    ...options,
    headers,
    body: options.body !== undefined && typeof options.body !== 'string'
      ? JSON.stringify(options.body)
      : options.body,
  });

  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    const err = new Error(payload.error || `Request failed (${response.status})`);
    err.status = response.status;
    err.code = payload.code || 'ERROR';
    throw err;
  }
  return payload;
}

export function formatCurrency(amount) {
  const num = Number(amount || 0);
  const sign = num < 0 ? '-' : '';
  return `${sign}$${Math.abs(num).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function formatDateTime(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return String(iso);
  return d.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function setAlert(el, type, message) {
  if (!el) return;
  if (!message) {
    el.hidden = true;
    el.textContent = '';
    el.className = 'alert';
    return;
  }
  el.hidden = false;
  el.className = `alert alert-${type}`;
  el.textContent = message;
}

export function renderAuthGate(container, { title, description, onOpenAuth }) {
  container.innerHTML = `
    <div class="panel">
      <div class="empty-state">
        <p class="item-title mb-sm">${escapeHtml(title)}</p>
        <p class="mb-md">${escapeHtml(description)}</p>
        <button id="gate-signin-btn" class="btn btn-primary" type="button">Sign In or Create Account</button>
      </div>
    </div>
  `;
  container.querySelector('#gate-signin-btn')?.addEventListener('click', () => {
    onOpenAuth();
  });
}
