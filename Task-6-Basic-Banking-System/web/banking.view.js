import {
  apiFetch,
  escapeHtml,
  formatCurrency,
  formatDateTime,
  renderAuthGate,
  setAlert,
} from '/shared.js';

export async function mount(container, ctx) {
  const headerHtml = `
    <div class="page-header">
      <div>
        <p class="page-kicker">Task 06 · OOP Inheritance &amp; Financial Ledger</p>
        <h1 class="page-title">Basic Banking System</h1>
        <p class="page-desc">
          Manage Savings (minimum-balance &amp; 4.00% APY) and Checking (overdraft-enabled) accounts with atomic transfers and full audit logs.
        </p>
      </div>
      <span class="badge">Task-6-Basic-Banking-System</span>
    </div>
  `;

  if (!ctx.getUser()) {
    container.innerHTML = `${headerHtml}<div id="banking-gate"></div>`;
    renderAuthGate(container.querySelector('#banking-gate'), {
      title: 'Sign in to access your Banking Portal',
      description: 'Accounts, balances, and transaction ledgers are protected per authenticated user.',
      onOpenAuth: () => ctx.openAuthDialog('login'),
    });
    return;
  }

  let accounts = [];
  let selectedAccountNumber = '';

  container.innerHTML = `
    ${headerHtml}
    <div class="stat-grid mb-lg">
      <div class="stat-tile">
        <div class="readout-label">Active Accounts</div>
        <div class="stat-num" id="bank-total-count">0</div>
      </div>
      <div class="stat-tile">
        <div class="readout-label">Combined Balance</div>
        <div class="stat-num" id="bank-total-balance">$0.00</div>
      </div>
    </div>

    <div class="split-layout">
      <div class="stack-col">
        <section class="panel" aria-label="Accounts List">
          <div class="panel-header">
            <h2 class="panel-title">Your Accounts</h2>
          </div>
          <div id="bank-accounts-list" class="list-rows">
            <div class="loading-state">Loading accounts…</div>
          </div>
        </section>

        <section class="panel" aria-label="Transaction History">
          <div class="panel-header panel-header-wrap">
            <h2 class="panel-title" id="tx-panel-title">Transaction History</h2>
            <button id="bank-interest-btn" class="btn btn-secondary btn-sm" type="button" hidden>Apply Monthly Interest</button>
          </div>
          <div id="bank-tx-list">
            <div class="empty-state">Select or open an account to inspect its transaction ledger.</div>
          </div>
        </section>
      </div>

      <div class="stack-col">
        <section class="panel" aria-label="Open Account">
          <div class="panel-header">
            <h2 class="panel-title">Open New Account</h2>
          </div>
          <form id="open-account-form" class="stack-form">
            <div class="form-row">
              <div class="form-group">
                <label for="acc-type">Account Type</label>
                <select id="acc-type">
                  <option value="SAVINGS">Savings Account</option>
                  <option value="CHECKING">Checking Account</option>
                </select>
              </div>
              <div class="form-group">
                <label for="acc-holder">Holder Name</label>
                <input id="acc-holder" type="text" required value="${escapeHtml(ctx.getUser().name)}">
              </div>
            </div>
            <div class="form-row">
              <div class="form-group">
                <label for="acc-deposit">Opening Deposit ($)</label>
                <input id="acc-deposit" type="number" step="0.01" min="0" required value="500.00">
              </div>
              <div class="form-group" id="acc-rule-group">
                <label for="acc-rule-val" id="acc-rule-label">Minimum Balance ($)</label>
                <input id="acc-rule-val" type="number" step="0.01" min="0" required value="100.00">
              </div>
            </div>
            <div id="open-acc-alert" class="alert" hidden role="alert"></div>
            <button class="btn btn-primary" type="submit">Open Account</button>
          </form>
        </section>

        <section class="panel" aria-label="Perform Transaction">
          <div class="panel-header">
            <h2 class="panel-title">Transactions &amp; Transfers</h2>
          </div>
          <form id="tx-form" class="stack-form">
            <div class="form-group">
              <label for="tx-kind">Operation</label>
              <select id="tx-kind">
                <option value="DEPOSIT">Deposit</option>
                <option value="WITHDRAW">Withdraw</option>
                <option value="TRANSFER">Transfer Between Accounts</option>
              </select>
            </div>
            <div class="form-group">
              <label for="tx-account">Source / Target Account</label>
              <select id="tx-account" required></select>
            </div>
            <div class="form-group" id="tx-to-group" hidden>
              <label for="tx-to-account">Destination Account</label>
              <select id="tx-to-account"></select>
            </div>
            <div class="form-row">
              <div class="form-group">
                <label for="tx-amount">Amount ($)</label>
                <input id="tx-amount" type="number" step="0.01" min="0.01" required placeholder="0.00">
              </div>
              <div class="form-group" id="tx-note-group">
                <label for="tx-note">Note</label>
                <input id="tx-note" type="text" maxlength="120" placeholder="Optional reference">
              </div>
            </div>
            <div id="tx-alert" class="alert" hidden role="alert"></div>
            <button id="tx-submit-btn" class="btn btn-primary" type="submit">Execute Transaction</button>
          </form>
        </section>
      </div>
    </div>
  `;

  const accTypeSelect = container.querySelector('#acc-type');
  const ruleLabel = container.querySelector('#acc-rule-label');
  const ruleInput = container.querySelector('#acc-rule-val');
  const openAccForm = container.querySelector('#open-account-form');
  const openAccAlert = container.querySelector('#open-acc-alert');

  const txKindSelect = container.querySelector('#tx-kind');
  const txAccountSelect = container.querySelector('#tx-account');
  const txToGroup = container.querySelector('#tx-to-group');
  const txToSelect = container.querySelector('#tx-to-account');
  const txNoteGroup = container.querySelector('#tx-note-group');
  const txForm = container.querySelector('#tx-form');
  const txAlert = container.querySelector('#tx-alert');
  const txSubmitBtn = container.querySelector('#tx-submit-btn');

  const accountsList = container.querySelector('#bank-accounts-list');
  const txList = container.querySelector('#bank-tx-list');
  const txPanelTitle = container.querySelector('#tx-panel-title');
  const interestBtn = container.querySelector('#bank-interest-btn');

  accTypeSelect.addEventListener('change', () => {
    if (accTypeSelect.value === 'SAVINGS') {
      ruleLabel.textContent = 'Minimum Balance ($)';
      ruleInput.value = '100.00';
    } else {
      ruleLabel.textContent = 'Overdraft Limit ($)';
      ruleInput.value = '250.00';
    }
  });

  txKindSelect.addEventListener('change', () => {
    const isTransfer = txKindSelect.value === 'TRANSFER';
    txToGroup.hidden = !isTransfer;
    txNoteGroup.hidden = isTransfer;
  });

  async function loadTransactions(accountNumber) {
    if (!accountNumber) {
      txPanelTitle.textContent = 'Transaction History';
      interestBtn.hidden = true;
      txList.innerHTML = `<div class="empty-state">Open an account to view transactions.</div>`;
      return;
    }
    try {
      const data = await apiFetch(`/api/tasks/banking/accounts/${encodeURIComponent(accountNumber)}/transactions`);
      txPanelTitle.textContent = `Ledger · ${data.account.accountNumber}`;
      interestBtn.hidden = data.account.accountType !== 'SAVINGS';

      if (data.transactions.length === 0) {
        txList.innerHTML = `<div class="empty-state">No transactions recorded on this account yet.</div>`;
        return;
      }

      const typeBadge = {
        DEPOSIT: 'badge-success',
        TRANSFER_IN: 'badge-success',
        INTEREST: 'badge-accent',
        WITHDRAWAL: 'badge-warning',
        TRANSFER_OUT: 'badge-danger',
      };

      txList.innerHTML = `
        <div class="data-table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>Type</th>
                <th>Amount</th>
                <th>Balance</th>
                <th>Note</th>
                <th>Time</th>
              </tr>
            </thead>
            <tbody>
              ${data.transactions
                .map(
                  (tx) => `
                  <tr>
                    <td><span class="badge ${typeBadge[tx.type] || ''}">${escapeHtml(tx.type)}</span></td>
                    <td class="mono">${escapeHtml(formatCurrency(tx.amount))}</td>
                    <td class="mono">${escapeHtml(formatCurrency(tx.balanceAfter))}</td>
                    <td>${escapeHtml(tx.note)}</td>
                    <td class="muted-label">${escapeHtml(formatDateTime(tx.createdAt))}</td>
                  </tr>
                `
                )
                .join('')}
            </tbody>
          </table>
        </div>
      `;
    } catch (err) {
      txList.innerHTML = `<div class="alert alert-error">${escapeHtml(err.message)}</div>`;
    }
  }

  async function loadAccounts() {
    const data = await apiFetch('/api/tasks/banking/accounts');
    accounts = data.accounts;

    container.querySelector('#bank-total-count').textContent = String(accounts.length);
    container.querySelector('#bank-total-balance').textContent = formatCurrency(data.totalBalance);

    if (accounts.length === 0) {
      selectedAccountNumber = '';
      accountsList.innerHTML = `<div class="empty-state">No bank accounts yet. Open a Savings or Checking account on the right.</div>`;
      txAccountSelect.innerHTML = '';
      txToSelect.innerHTML = '';
      txSubmitBtn.disabled = true;
      await loadTransactions('');
      return;
    }

    txSubmitBtn.disabled = false;
    if (!selectedAccountNumber || !accounts.some((a) => a.accountNumber === selectedAccountNumber)) {
      selectedAccountNumber = accounts[0].accountNumber;
    }

    const optionsHtml = accounts
      .map(
        (a) =>
          `<option value="${escapeHtml(a.accountNumber)}">${escapeHtml(a.accountNumber)} (${escapeHtml(a.accountType)}) — ${escapeHtml(formatCurrency(a.balance))}</option>`
      )
      .join('');
    txAccountSelect.innerHTML = optionsHtml;
    txToSelect.innerHTML = optionsHtml;
    if (accounts.length > 1) {
      txToSelect.selectedIndex = 1;
    }

    accountsList.innerHTML = accounts
      .map((a) => {
        const isSelected = a.accountNumber === selectedAccountNumber;
        const ruleText =
          a.accountType === 'SAVINGS'
            ? `Min bal ${formatCurrency(a.minimumBalance)} · ${a.annualInterestRatePct}% APY`
            : `Overdraft ${formatCurrency(a.overdraftLimit)}`;
        return `
          <div class="list-row ${isSelected ? 'list-row-selected' : ''}">
            <div class="flex-1">
              <div class="inline-actions">
                <span class="mono item-title">${escapeHtml(a.accountNumber)}</span>
                <span class="badge ${a.accountType === 'SAVINGS' ? 'badge-accent' : ''}">${escapeHtml(a.accountType)}</span>
              </div>
              <div class="muted-label mt-sm">${escapeHtml(a.holderName)} · ${escapeHtml(ruleText)}</div>
            </div>
            <div class="text-right">
              <div class="item-price">${escapeHtml(formatCurrency(a.balance))}</div>
              <button class="btn btn-ghost btn-sm select-acc-btn" data-acc="${escapeHtml(a.accountNumber)}" type="button">
                ${isSelected ? 'Inspecting' : 'View Ledger'}
              </button>
            </div>
          </div>
        `;
      })
      .join('');

    accountsList.querySelectorAll('.select-acc-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        selectedAccountNumber = btn.dataset.acc;
        void loadAccounts();
      });
    });

    await loadTransactions(selectedAccountNumber);
  }

  openAccForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    setAlert(openAccAlert, '', '');
    try {
      const type = accTypeSelect.value;
      const body = {
        accountType: type,
        holderName: container.querySelector('#acc-holder').value,
        initialDeposit: Number(container.querySelector('#acc-deposit').value),
      };
      if (type === 'SAVINGS') {
        body.minimumBalance = Number(ruleInput.value);
      } else {
        body.overdraftLimit = Number(ruleInput.value);
      }
      const res = await apiFetch('/api/tasks/banking/accounts', { method: 'POST', body });
      selectedAccountNumber = res.account.accountNumber;
      setAlert(openAccAlert, 'success', `Opened ${res.account.accountNumber}.`);
      await loadAccounts();
    } catch (err) {
      setAlert(openAccAlert, 'error', err.message);
    }
  });

  txForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    setAlert(txAlert, '', '');
    txSubmitBtn.disabled = true;

    try {
      const kind = txKindSelect.value;
      const amount = Number(container.querySelector('#tx-amount').value);
      if (kind === 'TRANSFER') {
        await apiFetch('/api/tasks/banking/transfer', {
          method: 'POST',
          body: {
            fromAccountNumber: txAccountSelect.value,
            toAccountNumber: txToSelect.value,
            amount,
          },
        });
        setAlert(txAlert, 'success', `Transferred ${formatCurrency(amount)}.`);
      } else {
        const endpoint = kind === 'DEPOSIT' ? '/api/tasks/banking/deposit' : '/api/tasks/banking/withdraw';
        await apiFetch(endpoint, {
          method: 'POST',
          body: {
            accountNumber: txAccountSelect.value,
            amount,
            note: container.querySelector('#tx-note').value,
          },
        });
        setAlert(txAlert, 'success', `${kind === 'DEPOSIT' ? 'Deposited' : 'Withdrew'} ${formatCurrency(amount)}.`);
      }
      selectedAccountNumber = txAccountSelect.value;
      container.querySelector('#tx-amount').value = '';
      container.querySelector('#tx-note').value = '';
      await loadAccounts();
    } catch (err) {
      setAlert(txAlert, 'error', err.message);
    } finally {
      txSubmitBtn.disabled = accounts.length === 0;
    }
  });

  interestBtn.addEventListener('click', async () => {
    if (!selectedAccountNumber) return;
    setAlert(txAlert, '', '');
    try {
      const res = await apiFetch(`/api/tasks/banking/accounts/${encodeURIComponent(selectedAccountNumber)}/interest`, {
        method: 'POST',
      });
      setAlert(txAlert, 'success', `Credited monthly interest: ${formatCurrency(res.interestCredited)}.`);
      await loadAccounts();
    } catch (err) {
      setAlert(txAlert, 'error', err.message);
    }
  });

  await loadAccounts();
}
