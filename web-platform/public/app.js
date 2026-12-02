import { apiFetch, escapeHtml, setAlert } from '/shared.js';

const ROUTES = {
  overview: { label: 'Overview', loader: null },
  calculator: {
    label: '01 · Calculator',
    loader: () => import('/modules/task-1/calculator.view.js?v=2'),
  },
  temperature: {
    label: '02 · Temperature Converter',
    loader: () => import('/modules/task-2/temperature.view.js?v=2'),
  },
  todos: {
    label: '03 · To-Do Ledger',
    loader: () => import('/modules/task-3/todo.view.js?v=2'),
  },
  game: {
    label: '04 · Number Guessing Game',
    loader: () => import('/modules/task-4/game.view.js?v=2'),
  },
  analyzer: {
    label: '05 · Text File Analyzer',
    loader: () => import('/modules/task-5/analyzer.view.js?v=2'),
  },
  banking: {
    label: '06 · Banking System',
    loader: () => import('/modules/task-6/banking.view.js?v=2'),
  },
};

const state = {
  user: null,
  currentRoute: 'overview',
  authMode: 'login',
};

const viewRoot = document.getElementById('view-root');
const breadcrumbEl = document.getElementById('active-breadcrumb');
const authControlsEl = document.getElementById('auth-controls');
const sidebarEl = document.getElementById('sidebar-nav');
const backdropEl = document.getElementById('sidebar-backdrop');
const menuToggleBtn = document.getElementById('menu-toggle');

const authDialog = document.getElementById('auth-dialog');
const authDialogClose = document.getElementById('auth-dialog-close');
const tabLogin = document.getElementById('tab-login');
const tabRegister = document.getElementById('tab-register');
const authForm = document.getElementById('auth-form');
const authNameGroup = document.getElementById('auth-name-group');
const authNameInput = document.getElementById('auth-name');
const authEmailInput = document.getElementById('auth-email');
const authPasswordInput = document.getElementById('auth-password');
const authFeedback = document.getElementById('auth-feedback');
const authSubmitBtn = document.getElementById('auth-submit-btn');

function setSidebarOpen(open) {
  sidebarEl.classList.toggle('open', open);
  backdropEl.hidden = !open;
  menuToggleBtn.setAttribute('aria-expanded', String(open));
}

menuToggleBtn.addEventListener('click', () => {
  setSidebarOpen(!sidebarEl.classList.contains('open'));
});
backdropEl.addEventListener('click', () => setSidebarOpen(false));

function setAuthMode(mode) {
  state.authMode = mode;
  const isRegister = mode === 'register';
  tabLogin.classList.toggle('active', !isRegister);
  tabRegister.classList.toggle('active', isRegister);
  tabLogin.setAttribute('aria-selected', String(!isRegister));
  tabRegister.setAttribute('aria-selected', String(isRegister));
  authNameGroup.hidden = !isRegister;
  authNameInput.required = isRegister;
  authPasswordInput.autocomplete = isRegister ? 'new-password' : 'current-password';
  authSubmitBtn.textContent = isRegister ? 'Create Account' : 'Sign In';
  setAlert(authFeedback, '', '');
}

function openAuthDialog(mode = 'login') {
  setAuthMode(mode);
  authForm.reset();
  if (typeof authDialog.showModal === 'function') {
    authDialog.showModal();
  } else {
    authDialog.setAttribute('open', 'true');
  }
}

function closeAuthDialog() {
  if (typeof authDialog.close === 'function' && authDialog.open) {
    authDialog.close();
  } else {
    authDialog.removeAttribute('open');
  }
}

tabLogin.addEventListener('click', () => setAuthMode('login'));
tabRegister.addEventListener('click', () => setAuthMode('register'));
authDialogClose.addEventListener('click', closeAuthDialog);
authDialog.addEventListener('click', (e) => {
  if (e.target === authDialog) closeAuthDialog();
});

authForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  setAlert(authFeedback, '', '');
  authSubmitBtn.disabled = true;
  authSubmitBtn.textContent = state.authMode === 'register' ? 'Creating…' : 'Signing in…';

  try {
    const endpoint = state.authMode === 'register' ? '/api/auth/register' : '/api/auth/login';
    const payload = {
      email: authEmailInput.value.trim(),
      password: authPasswordInput.value,
    };
    if (state.authMode === 'register') {
      payload.name = authNameInput.value.trim();
    }

    const res = await apiFetch(endpoint, { method: 'POST', body: payload });
    state.user = res.user;
    renderAuthControls();
    closeAuthDialog();
    await renderRoute(state.currentRoute);
  } catch (err) {
    setAlert(authFeedback, 'error', err.message);
  } finally {
    authSubmitBtn.disabled = false;
    authSubmitBtn.textContent = state.authMode === 'register' ? 'Create Account' : 'Sign In';
  }
});

function renderAuthControls() {
  if (state.user) {
    authControlsEl.innerHTML = `
      <div class="user-pill">
        <span class="badge badge-accent">${escapeHtml(state.user.name)}</span>
        <button id="logout-btn" class="btn btn-secondary btn-sm" type="button">Sign Out</button>
      </div>
    `;
    document.getElementById('logout-btn')?.addEventListener('click', async () => {
      await apiFetch('/api/auth/logout', { method: 'POST' });
      state.user = null;
      renderAuthControls();
      await renderRoute(state.currentRoute);
    });
  } else {
    authControlsEl.innerHTML = `
      <div class="inline-actions">
        <button id="open-login-btn" class="btn btn-secondary btn-sm" type="button">Sign In</button>
        <button id="open-register-btn" class="btn btn-primary btn-sm" type="button">Create Account</button>
      </div>
    `;
    document.getElementById('open-login-btn')?.addEventListener('click', () => openAuthDialog('login'));
    document.getElementById('open-register-btn')?.addEventListener('click', () => openAuthDialog('register'));
  }
}

function renderOverview() {
  const modules = [
    {
      route: 'calculator',
      code: 'TASK 01 · CORE LOGIC',
      title: 'Precision Calculator',
      desc: 'Menu-driven arithmetic operations (+, −, ×, ÷, %, ^, √) with explicit division-by-zero handling and persistent history.',
      folder: 'Task-1-Calculator-Application',
    },
    {
      route: 'temperature',
      code: 'TASK 02 · UNIT ENGINE',
      title: 'Temperature Converter',
      desc: 'Bi-directional Celsius, Fahrenheit, and Kelvin conversion with physical absolute-zero bounds and formula display.',
      folder: 'Task-2-Temperature-Converter',
    },
    {
      route: 'todos',
      code: 'TASK 03 · OOP & LISTS',
      title: 'To-Do Ledger',
      desc: 'Authenticated task management with priority levels, due dates, status filtering, and persistent SQLite storage.',
      folder: 'Task-3-To-Do-List-Application',
    },
    {
      route: 'game',
      code: 'TASK 04 · STATE & LOOPS',
      title: 'Number Guessing Game',
      desc: 'Server-validated secret targets across three difficulty tiers with high/low feedback and attempt tracking.',
      folder: 'Task-4-Number-Guessing-Game',
    },
    {
      route: 'analyzer',
      code: 'TASK 05 · FILE I/O & TEXT',
      title: 'Text File Analyzer',
      desc: 'Analyze uploaded text files or raw content for lines, words, characters, top frequencies, and line-level word search.',
      folder: 'Task-5-Text-File-Analyzer',
    },
    {
      route: 'banking',
      code: 'TASK 06 · INHERITANCE & LEDGER',
      title: 'Basic Banking System',
      desc: 'Savings and Checking accounts with minimum-balance and overdraft enforcement, atomic transfers, and audit history.',
      folder: 'Task-6-Basic-Banking-System',
    },
  ];

  viewRoot.innerHTML = `
    <div class="page-header">
      <div>
        <p class="page-kicker">SaiKet Systems · Java Development Internship Suite</p>
        <h1 class="page-title">Six Modular Engineering Applications</h1>
        <p class="page-desc">
          Each task lives in its own self-contained folder with standalone Java 21 OOP source code and tests,
          paired with lazy-loaded web modules backed by Node.js, SQLite, and session authentication.
        </p>
      </div>
      ${
        state.user
          ? `<span class="badge badge-success">Signed in as ${escapeHtml(state.user.email)}</span>`
          : `<button id="overview-cta-auth" class="btn btn-primary" type="button">Sign In to Sync Data</button>`
      }
    </div>

    <div class="grid-3">
      ${modules
        .map(
          (m) => `
          <article class="module-card">
            <span class="module-code">${m.code}</span>
            <h2>${m.title}</h2>
            <p>${m.desc}</p>
            <div class="module-meta">
              <span class="mono">${m.folder}/</span>
              <a class="btn btn-secondary btn-sm" href="#${m.route}" data-route="${m.route}">Open Module</a>
            </div>
          </article>
        `
        )
        .join('')}
    </div>
  `;

  document.getElementById('overview-cta-auth')?.addEventListener('click', () => openAuthDialog('register'));
}

function getRouteFromHash() {
  const raw = window.location.hash.replace(/^#/, '').trim().toLowerCase();
  return ROUTES[raw] ? raw : 'overview';
}

async function renderRoute(routeKey) {
  const route = ROUTES[routeKey] || ROUTES.overview;
  state.currentRoute = routeKey;
  breadcrumbEl.textContent = route.label;

  document.querySelectorAll('.nav-link').forEach((link) => {
    link.classList.toggle('active', link.dataset.route === routeKey);
  });

  setSidebarOpen(false);

  if (routeKey === 'overview') {
    renderOverview();
    return;
  }

  viewRoot.innerHTML = '<div class="loading-state">Loading module…</div>';
  try {
    const mod = await route.loader();
    await mod.mount(viewRoot, {
      getUser: () => state.user,
      openAuthDialog,
    });
  } catch (err) {
    viewRoot.innerHTML = `
      <div class="panel">
        <div class="alert alert-error" role="alert">
          Unable to load module: ${escapeHtml(err.message)}
        </div>
      </div>
    `;
  }
}

window.addEventListener('hashchange', () => {
  void renderRoute(getRouteFromHash());
});

async function bootstrap() {
  try {
    const me = await apiFetch('/api/auth/me');
    state.user = me.user;
  } catch {
    state.user = null;
  }
  renderAuthControls();
  await renderRoute(getRouteFromHash());
}

void bootstrap();
