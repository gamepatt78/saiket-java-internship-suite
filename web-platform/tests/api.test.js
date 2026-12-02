'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { createApp } = require('../src/app');

function extractCookie(setCookieHeader, name) {
  if (!setCookieHeader) return null;
  const list = Array.isArray(setCookieHeader) ? setCookieHeader : [setCookieHeader];
  for (const raw of list) {
    const first = raw.split(';')[0];
    if (first.startsWith(`${name}=`)) {
      return first;
    }
  }
  return null;
}

async function request(baseUrl, pathname, options = {}) {
  const headers = { ...(options.headers || {}) };
  if (options.body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }
  const res = await fetch(`${baseUrl}${pathname}`, {
    method: options.method || 'GET',
    headers,
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
  });
  const text = await res.text();
  let data = null;
  try {
    data = JSON.parse(text);
  } catch {
    data = text;
  }
  return { status: res.status, headers: res.headers, data };
}

test('Axiom Workbench full-stack integration suite', async (t) => {
  const platformRoot = path.resolve(__dirname, '..');
  const workspaceRoot = path.resolve(platformRoot, '..');
  const app = createApp({
    workspaceRoot,
    platformRoot,
    port: 0,
    host: '127.0.0.1',
    nodeEnv: 'test',
    dbPath: ':memory:',
    sessionSecret: 'test-secret-key-for-integration-suite',
    sessionTtlMs: 3600_000,
    maxBodyBytes: 1024 * 1024,
  });

  await new Promise((resolve) => app.server.listen(0, '127.0.0.1', resolve));
  const address = app.server.address();
  const baseUrl = `http://127.0.0.1:${address.port}`;

  t.after(async () => {
    await app.close();
  });

  let aliceCookie = '';
  let bobCookie = '';

  await t.test('Health check and static shell + lazy module serving', async () => {
    const health = await request(baseUrl, '/api/health');
    assert.equal(health.status, 200);
    assert.equal(health.data.status, 'ok');

    const html = await request(baseUrl, '/');
    assert.equal(html.status, 200);
    assert.match(html.data, /Axiom Workbench/);

    const mod1 = await request(baseUrl, '/modules/task-1/calculator.view.js');
    assert.equal(mod1.status, 200);
    assert.match(mod1.data, /export async function mount/);

    const blockedService = await request(baseUrl, '/modules/task-1/calculator.service.js');
    assert.equal(blockedService.status, 404);
  });

  await t.test('Authentication registration, duplicate prevention, login, and authorization gates', async () => {
    const unauthTodo = await request(baseUrl, '/api/tasks/todos');
    assert.equal(unauthTodo.status, 401);

    const regAlice = await request(baseUrl, '/api/auth/register', {
      method: 'POST',
      body: { name: 'Alice Dev', email: 'alice@example.com', password: 'Password123!' },
    });
    assert.equal(regAlice.status, 201);
    assert.equal(regAlice.data.user.email, 'alice@example.com');
    aliceCookie = extractCookie(regAlice.headers.getSetCookie(), 'axiom_sid');
    assert.ok(aliceCookie);

    const dupAlice = await request(baseUrl, '/api/auth/register', {
      method: 'POST',
      body: { name: 'Alice 2', email: 'alice@example.com', password: 'Password123!' },
    });
    assert.equal(dupAlice.status, 409);

    const badLogin = await request(baseUrl, '/api/auth/login', {
      method: 'POST',
      body: { email: 'alice@example.com', password: 'WrongPassword' },
    });
    assert.equal(badLogin.status, 401);

    const regBob = await request(baseUrl, '/api/auth/register', {
      method: 'POST',
      body: { name: 'Bob Dev', email: 'bob@example.com', password: 'Password123!' },
    });
    assert.equal(regBob.status, 201);
    bobCookie = extractCookie(regBob.headers.getSetCookie(), 'axiom_sid');
    assert.ok(bobCookie);
  });

  await t.test('Task 1: Calculator evaluation, division-by-zero handling, and history', async () => {
    const add = await request(baseUrl, '/api/tasks/calculator/evaluate', {
      method: 'POST',
      headers: { Cookie: aliceCookie },
      body: { operator: '+', a: 12.5, b: 7.5 },
    });
    assert.equal(add.status, 200);
    assert.equal(add.data.result, 20);

    const divZero = await request(baseUrl, '/api/tasks/calculator/evaluate', {
      method: 'POST',
      headers: { Cookie: aliceCookie },
      body: { operator: '/', a: 10, b: 0 },
    });
    assert.equal(divZero.status, 400);
    assert.equal(divZero.data.code, 'DIVISION_BY_ZERO');

    const negSqrt = await request(baseUrl, '/api/tasks/calculator/evaluate', {
      method: 'POST',
      headers: { Cookie: aliceCookie },
      body: { operator: 'sqrt', a: -4 },
    });
    assert.equal(negSqrt.status, 400);

    const hist = await request(baseUrl, '/api/tasks/calculator/history', {
      headers: { Cookie: aliceCookie },
    });
    assert.equal(hist.status, 200);
    assert.equal(hist.data.history.length, 1);
  });

  await t.test('Task 2: Temperature conversions and absolute-zero validation', async () => {
    const conv = await request(baseUrl, '/api/tasks/temperature/convert', {
      method: 'POST',
      headers: { Cookie: aliceCookie },
      body: { value: 100, from: 'CELSIUS', to: 'FAHRENHEIT' },
    });
    assert.equal(conv.status, 200);
    assert.equal(conv.data.outputValue, 212);
    assert.equal(conv.data.equivalents.kelvin, 373.15);

    const invalid = await request(baseUrl, '/api/tasks/temperature/convert', {
      method: 'POST',
      body: { value: -5, from: 'KELVIN', to: 'CELSIUS' },
    });
    assert.equal(invalid.status, 400);
    assert.equal(invalid.data.code, 'BELOW_ABSOLUTE_ZERO');
  });

  await t.test('Task 3: To-Do CRUD, filtering, and cross-user isolation', async () => {
    const created = await request(baseUrl, '/api/tasks/todos', {
      method: 'POST',
      headers: { Cookie: aliceCookie },
      body: { title: 'Verify Java modules', priority: 'HIGH', dueDate: '2026-12-15' },
    });
    assert.equal(created.status, 201);
    const todoId = created.data.task.id;

    // Bob cannot patch Alice's task
    const bobPatch = await request(baseUrl, `/api/tasks/todos/${todoId}`, {
      method: 'PATCH',
      headers: { Cookie: bobCookie },
      body: { status: 'COMPLETED' },
    });
    assert.equal(bobPatch.status, 404);

    const alicePatch = await request(baseUrl, `/api/tasks/todos/${todoId}`, {
      method: 'PATCH',
      headers: { Cookie: aliceCookie },
      body: { status: 'COMPLETED' },
    });
    assert.equal(alicePatch.status, 200);
    assert.equal(alicePatch.data.task.status, 'COMPLETED');

    const list = await request(baseUrl, '/api/tasks/todos?status=COMPLETED', {
      headers: { Cookie: aliceCookie },
    });
    assert.equal(list.status, 200);
    assert.equal(list.data.tasks.length, 1);

    const del = await request(baseUrl, `/api/tasks/todos/${todoId}`, {
      method: 'DELETE',
      headers: { Cookie: aliceCookie },
    });
    assert.equal(del.status, 200);
  });

  await t.test('Task 4: Number Guessing Game server-side binary search flow', async () => {
    const started = await request(baseUrl, '/api/tasks/game/start', {
      method: 'POST',
      headers: { Cookie: aliceCookie },
      body: { difficulty: 'EASY' },
    });
    assert.equal(started.status, 201);
    assert.equal(started.data.game.target, undefined);

    const gameId = started.data.game.id;
    let low = 1;
    let high = 50;
    let solved = false;

    for (let step = 0; step < 8 && !solved; step += 1) {
      const mid = Math.floor((low + high) / 2);
      const res = await request(baseUrl, `/api/tasks/game/${gameId}/guess`, {
        method: 'POST',
        headers: { Cookie: aliceCookie },
        body: { guess: mid },
      });
      assert.equal(res.status, 200);
      if (res.data.outcome === 'TOO_LOW') {
        low = mid + 1;
      } else if (res.data.outcome === 'TOO_HIGH') {
        high = mid - 1;
      } else {
        assert.equal(res.data.outcome, 'CORRECT');
        assert.equal(res.data.target, mid);
        solved = true;
      }
    }
    assert.ok(solved, 'Binary search must solve Easy (1-50) within 8 attempts');

    const stats = await request(baseUrl, '/api/tasks/game/stats', {
      headers: { Cookie: aliceCookie },
    });
    assert.equal(stats.status, 200);
    assert.equal(stats.data.gamesWon, 1);
  });

  await t.test('Task 5: Text File Analyzer counts, word search, and saved reports', async () => {
    const analysis = await request(baseUrl, '/api/tasks/analyzer/analyze', {
      method: 'POST',
      headers: { Cookie: aliceCookie },
      body: {
        filename: 'notes.txt',
        content: 'Java builds reliable APIs.\njava powers modular apps.',
        query: 'Java',
        caseSensitive: false,
        saveReport: true,
      },
    });
    assert.equal(analysis.status, 200);
    assert.equal(analysis.data.lineCount, 2);
    assert.equal(analysis.data.wordCount, 8);
    assert.equal(analysis.data.searchResult.totalOccurrences, 2);
    assert.ok(analysis.data.savedReport.id);

    const reports = await request(baseUrl, '/api/tasks/analyzer/reports', {
      headers: { Cookie: aliceCookie },
    });
    assert.equal(reports.status, 200);
    assert.equal(reports.data.reports.length, 1);
  });

  await t.test('Task 6: Banking accounts, inheritance rules, atomic transfer, and isolation', async () => {
    const savRes = await request(baseUrl, '/api/tasks/banking/accounts', {
      method: 'POST',
      headers: { Cookie: aliceCookie },
      body: {
        accountType: 'SAVINGS',
        holderName: 'Alice Dev',
        initialDeposit: 500,
        minimumBalance: 100,
      },
    });
    assert.equal(savRes.status, 201);
    const savNum = savRes.data.account.accountNumber;

    const chkRes = await request(baseUrl, '/api/tasks/banking/accounts', {
      method: 'POST',
      headers: { Cookie: aliceCookie },
      body: {
        accountType: 'CHECKING',
        holderName: 'Alice Dev',
        initialDeposit: 200,
        overdraftLimit: 150,
      },
    });
    assert.equal(chkRes.status, 201);
    const chkNum = chkRes.data.account.accountNumber;

    // Savings minimum balance violation
    const badWithdraw = await request(baseUrl, '/api/tasks/banking/withdraw', {
      method: 'POST',
      headers: { Cookie: aliceCookie },
      body: { accountNumber: savNum, amount: 450 },
    });
    assert.equal(badWithdraw.status, 400);
    assert.equal(badWithdraw.data.code, 'INSUFFICIENT_FUNDS');

    // Checking overdraft allowed down to -150
    const overdraftDraw = await request(baseUrl, '/api/tasks/banking/withdraw', {
      method: 'POST',
      headers: { Cookie: aliceCookie },
      body: { accountNumber: chkNum, amount: 300, note: 'Overdraft test' },
    });
    assert.equal(overdraftDraw.status, 200);
    assert.equal(overdraftDraw.data.account.balance, -100);

    // Atomic transfer from Savings to Checking
    const transfer = await request(baseUrl, '/api/tasks/banking/transfer', {
      method: 'POST',
      headers: { Cookie: aliceCookie },
      body: { fromAccountNumber: savNum, toAccountNumber: chkNum, amount: 150 },
    });
    assert.equal(transfer.status, 200);
    assert.equal(transfer.data.fromAccount.balance, 350);
    assert.equal(transfer.data.toAccount.balance, 50);

    // Bob cannot view Alice's account ledger
    const bobView = await request(baseUrl, `/api/tasks/banking/accounts/${savNum}/transactions`, {
      headers: { Cookie: bobCookie },
    });
    assert.equal(bobView.status, 404);

    // Apply monthly interest to Savings
    const interest = await request(baseUrl, `/api/tasks/banking/accounts/${savNum}/interest`, {
      method: 'POST',
      headers: { Cookie: aliceCookie },
    });
    assert.equal(interest.status, 200);
    assert.ok(interest.data.interestCredited > 0);
  });
});
