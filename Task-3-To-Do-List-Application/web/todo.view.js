import { apiFetch, escapeHtml, formatDateTime, renderAuthGate, setAlert } from '/shared.js';

export async function mount(container, ctx) {
  const headerHtml = `
    <div class="page-header">
      <div>
        <p class="page-kicker">Task 03 · Object-Oriented Task Management</p>
        <h1 class="page-title">To-Do Ledger</h1>
        <p class="page-desc">Create, prioritize, filter, and complete tasks persisted to your personal SQLite workspace.</p>
      </div>
      <span class="badge">Task-3-To-Do-List-Application</span>
    </div>
  `;

  if (!ctx.getUser()) {
    container.innerHTML = `${headerHtml}<div id="todo-gate"></div>`;
    renderAuthGate(container.querySelector('#todo-gate'), {
      title: 'Sign in to manage your To-Do Ledger',
      description: 'Tasks are isolated per authenticated user account and stored securely in SQLite.',
      onOpenAuth: () => ctx.openAuthDialog('login'),
    });
    return;
  }

  let activeFilter = 'ALL';
  let searchQuery = '';

  container.innerHTML = `
    ${headerHtml}
    <div class="split-layout">
      <section class="panel" aria-label="New Task Form">
        <div class="panel-header">
          <h2 class="panel-title">Add Task</h2>
        </div>

        <form id="todo-form" class="stack-form">
          <div class="form-group">
            <label for="todo-title">Task Title</label>
            <input id="todo-title" type="text" maxlength="140" required placeholder="e.g. Review BankingSystem unit tests">
          </div>
          <div class="form-group">
            <label for="todo-desc">Description (optional)</label>
            <input id="todo-desc" type="text" maxlength="1000" placeholder="Implementation notes or acceptance criteria">
          </div>
          <div class="form-row">
            <div class="form-group">
              <label for="todo-priority">Priority</label>
              <select id="todo-priority">
                <option value="LOW">LOW</option>
                <option value="MEDIUM" selected>MEDIUM</option>
                <option value="HIGH">HIGH</option>
              </select>
            </div>
            <div class="form-group">
              <label for="todo-due">Due Date (optional)</label>
              <input id="todo-due" type="date">
            </div>
          </div>

          <div id="todo-alert" class="alert" hidden role="alert"></div>
          <button id="todo-submit" class="btn btn-primary" type="submit">Add Task</button>
        </form>

        <div class="stat-grid mt-lg">
          <div class="stat-tile">
            <div class="readout-label">Total</div>
            <div class="stat-num" id="todo-stat-total">0</div>
          </div>
          <div class="stat-tile">
            <div class="readout-label">Pending</div>
            <div class="stat-num" id="todo-stat-pending">0</div>
          </div>
          <div class="stat-tile">
            <div class="readout-label">Completed</div>
            <div class="stat-num" id="todo-stat-completed">0</div>
          </div>
        </div>
      </section>

      <section class="panel" aria-label="Task List">
        <div class="panel-header panel-header-wrap">
          <h2 class="panel-title">Tasks</h2>
          <div class="inline-actions">
            <button type="button" class="btn btn-secondary btn-sm filter-btn active" data-filter="ALL">All</button>
            <button type="button" class="btn btn-ghost btn-sm filter-btn" data-filter="PENDING">Pending</button>
            <button type="button" class="btn btn-ghost btn-sm filter-btn" data-filter="COMPLETED">Completed</button>
          </div>
        </div>

        <div class="form-group mb-md">
          <label for="todo-search" class="muted-label">Filter by keyword</label>
          <input id="todo-search" type="text" placeholder="Search tasks…">
        </div>

        <div id="todo-list" class="list-rows">
          <div class="loading-state">Loading tasks…</div>
        </div>
      </section>
    </div>
  `;

  const form = container.querySelector('#todo-form');
  const alertEl = container.querySelector('#todo-alert');
  const submitBtn = container.querySelector('#todo-submit');
  const listEl = container.querySelector('#todo-list');
  const searchInput = container.querySelector('#todo-search');
  const filterBtns = container.querySelectorAll('.filter-btn');

  async function loadTasks() {
    try {
      const params = new URLSearchParams();
      if (activeFilter !== 'ALL') params.set('status', activeFilter);
      if (searchQuery) params.set('q', searchQuery);

      const data = await apiFetch(`/api/tasks/todos?${params.toString()}`);
      container.querySelector('#todo-stat-total').textContent = String(data.summary.total);
      container.querySelector('#todo-stat-pending').textContent = String(data.summary.pending);
      container.querySelector('#todo-stat-completed').textContent = String(data.summary.completed);

      if (data.tasks.length === 0) {
        listEl.innerHTML = `<div class="empty-state">No tasks match the current filter.</div>`;
        return;
      }

      const priorityClass = {
        HIGH: 'badge-danger',
        MEDIUM: 'badge-warning',
        LOW: 'badge',
      };

      listEl.innerHTML = data.tasks
        .map((task) => {
          const done = task.status === 'COMPLETED';
          return `
            <div class="list-row list-row-col">
              <div>
                <div class="inline-actions mb-sm">
                  <span class="badge ${priorityClass[task.priority] || ''}">${escapeHtml(task.priority)}</span>
                  ${task.dueDate ? `<span class="muted-label mono">Due ${escapeHtml(task.dueDate)}</span>` : ''}
                  <span class="muted-label">${escapeHtml(formatDateTime(task.createdAt))}</span>
                </div>
                <div class="item-title ${done ? 'todo-done-title' : ''}">${escapeHtml(task.title)}</div>
                ${
                  task.description
                    ? `<div class="muted-label mt-sm">${escapeHtml(task.description)}</div>`
                    : ''
                }
              </div>
              <div class="inline-actions">
                <button class="btn btn-secondary btn-sm toggle-todo-btn" data-id="${task.id}" data-next="${done ? 'PENDING' : 'COMPLETED'}" type="button">
                  ${done ? 'Reopen' : 'Complete'}
                </button>
                <button class="btn btn-danger btn-sm delete-todo-btn" data-id="${task.id}" type="button">
                  Delete
                </button>
              </div>
            </div>
          `;
        })
        .join('');

      listEl.querySelectorAll('.toggle-todo-btn').forEach((btn) => {
        btn.addEventListener('click', async () => {
          btn.disabled = true;
          try {
            await apiFetch(`/api/tasks/todos/${btn.dataset.id}`, {
              method: 'PATCH',
              body: { status: btn.dataset.next },
            });
            await loadTasks();
          } catch (err) {
            setAlert(alertEl, 'error', err.message);
          }
        });
      });

      listEl.querySelectorAll('.delete-todo-btn').forEach((btn) => {
        btn.addEventListener('click', async () => {
          btn.disabled = true;
          try {
            await apiFetch(`/api/tasks/todos/${btn.dataset.id}`, { method: 'DELETE' });
            await loadTasks();
          } catch (err) {
            setAlert(alertEl, 'error', err.message);
          }
        });
      });
    } catch (err) {
      listEl.innerHTML = `<div class="alert alert-error">${escapeHtml(err.message)}</div>`;
    }
  }

  filterBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      activeFilter = btn.dataset.filter;
      filterBtns.forEach((b) => {
        b.className = `btn btn-sm filter-btn ${b === btn ? 'btn-secondary active' : 'btn-ghost'}`;
      });
      void loadTasks();
    });
  });

  searchInput.addEventListener('input', () => {
    searchQuery = searchInput.value.trim();
    void loadTasks();
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    setAlert(alertEl, '', '');
    submitBtn.disabled = true;
    submitBtn.textContent = 'Saving…';

    try {
      await apiFetch('/api/tasks/todos', {
        method: 'POST',
        body: {
          title: container.querySelector('#todo-title').value,
          description: container.querySelector('#todo-desc').value,
          priority: container.querySelector('#todo-priority').value,
          dueDate: container.querySelector('#todo-due').value || null,
        },
      });
      form.reset();
      await loadTasks();
    } catch (err) {
      setAlert(alertEl, 'error', err.message);
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = 'Add Task';
    }
  });

  await loadTasks();
}
