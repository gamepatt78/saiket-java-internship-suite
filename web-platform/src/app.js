'use strict';

const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const { URL } = require('node:url');

const { initializeDatabase } = require('./db');
const { createAuthService } = require('./auth');
const {
  AppError,
  applySecurityHeaders,
  sendJson,
  sendError,
  readJsonBody,
  MIME_TYPES,
} = require('./http-utils');

const { createCalculatorService } = require('../../Task-1-Calculator-Application/web/calculator.service');
const { createTemperatureService } = require('../../Task-2-Temperature-Converter/web/temperature.service');
const { createTodoService } = require('../../Task-3-To-Do-List-Application/web/todo.service');
const { createGameService } = require('../../Task-4-Number-Guessing-Game/web/game.service');
const { createAnalyzerService } = require('../../Task-5-Text-File-Analyzer/web/analyzer.service');
const { createBankingService } = require('../../Task-6-Basic-Banking-System/web/banking.service');

function createApp(config) {
  const db = initializeDatabase(config.dbPath);
  const auth = createAuthService(db, config);

  const services = {
    calculator: createCalculatorService({ db, auth, AppError }),
    temperature: createTemperatureService({ db, auth, AppError }),
    todo: createTodoService({ db, auth, AppError }),
    game: createGameService({ db, auth, AppError }),
    analyzer: createAnalyzerService({ db, auth, AppError }),
    banking: createBankingService({ db, auth, AppError }),
  };

  const publicDir = path.join(config.platformRoot, 'public');
  const taskModuleRoots = {
    '/modules/task-1/': path.join(config.workspaceRoot, 'Task-1-Calculator-Application', 'web'),
    '/modules/task-2/': path.join(config.workspaceRoot, 'Task-2-Temperature-Converter', 'web'),
    '/modules/task-3/': path.join(config.workspaceRoot, 'Task-3-To-Do-List-Application', 'web'),
    '/modules/task-4/': path.join(config.workspaceRoot, 'Task-4-Number-Guessing-Game', 'web'),
    '/modules/task-5/': path.join(config.workspaceRoot, 'Task-5-Text-File-Analyzer', 'web'),
    '/modules/task-6/': path.join(config.workspaceRoot, 'Task-6-Basic-Banking-System', 'web'),
  };

  function serveStaticFile(res, baseDir, relativePath) {
    const cleanRel = relativePath.replace(/^\/+/, '');
    const resolved = path.resolve(baseDir, cleanRel);
    const normalizedBase = path.resolve(baseDir) + path.sep;
    if (!resolved.startsWith(normalizedBase) && resolved !== path.resolve(baseDir)) {
      sendJson(res, 403, { error: 'Forbidden' });
      return true;
    }
    if (!fs.existsSync(resolved) || !fs.statSync(resolved).isFile()) {
      return false;
    }

    const ext = path.extname(resolved).toLowerCase();
    const contentType = MIME_TYPES[ext] || 'application/octet-stream';
    const content = fs.readFileSync(resolved);

    applySecurityHeaders(res);
    res.writeHead(200, {
      'Content-Type': contentType,
      'Cache-Control': ext === '.html' || ext === '.js' || ext === '.css' ? 'no-cache' : 'public, max-age=3600',
    });
    res.end(content);
    return true;
  }

  async function handleRequest(req, res) {
    const urlObj = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
    const pathname = decodeURIComponent(urlObj.pathname);

    try {
      if (pathname.startsWith('/api/')) {
        if (req.method === 'GET' && pathname === '/api/health') {
          sendJson(res, 200, { status: 'ok', timestamp: new Date().toISOString() });
          return;
        }

        if (req.method === 'POST' && pathname === '/api/auth/register') {
          const body = await readJsonBody(req, config.maxBodyBytes);
          const { user, cookie } = auth.register(body);
          sendJson(res, 201, { user }, { 'Set-Cookie': cookie });
          return;
        }

        if (req.method === 'POST' && pathname === '/api/auth/login') {
          const body = await readJsonBody(req, config.maxBodyBytes);
          const { user, cookie } = auth.login(body);
          sendJson(res, 200, { user }, { 'Set-Cookie': cookie });
          return;
        }

        if (req.method === 'POST' && pathname === '/api/auth/logout') {
          const cookie = auth.logout(req);
          sendJson(res, 200, { loggedOut: true }, { 'Set-Cookie': cookie });
          return;
        }

        if (req.method === 'GET' && pathname === '/api/auth/me') {
          const user = auth.getAuthenticatedUser(req);
          sendJson(res, 200, { user });
          return;
        }

        const boundRead = (r) => readJsonBody(r, config.maxBodyBytes);
        if (pathname.startsWith('/api/tasks/calculator')) {
          if (await services.calculator.handle(req, res, pathname, boundRead, sendJson)) return;
        } else if (pathname.startsWith('/api/tasks/temperature')) {
          if (await services.temperature.handle(req, res, pathname, boundRead, sendJson)) return;
        } else if (pathname.startsWith('/api/tasks/todos')) {
          if (await services.todo.handle(req, res, pathname, urlObj, boundRead, sendJson)) return;
        } else if (pathname.startsWith('/api/tasks/game')) {
          if (await services.game.handle(req, res, pathname, boundRead, sendJson)) return;
        } else if (pathname.startsWith('/api/tasks/analyzer')) {
          if (await services.analyzer.handle(req, res, pathname, boundRead, sendJson)) return;
        } else if (pathname.startsWith('/api/tasks/banking')) {
          if (await services.banking.handle(req, res, pathname, boundRead, sendJson)) return;
        }

        throw new AppError(404, 'API endpoint not found.', 'NOT_FOUND');
      }

      if (req.method !== 'GET' && req.method !== 'HEAD') {
        sendJson(res, 405, { error: 'Method not allowed.' });
        return;
      }

      for (const [prefix, dir] of Object.entries(taskModuleRoots)) {
        if (pathname.startsWith(prefix)) {
          const rel = pathname.slice(prefix.length);
          if (rel.endsWith('.view.js') && serveStaticFile(res, dir, rel)) {
            return;
          }
          sendJson(res, 404, { error: 'Module file not found.' });
          return;
        }
      }

      if (pathname === '/' || pathname === '/index.html') {
        if (serveStaticFile(res, publicDir, 'index.html')) return;
      }

      if (serveStaticFile(res, publicDir, pathname)) {
        return;
      }

      // SPA fallback for client routes
      if (!path.extname(pathname)) {
        if (serveStaticFile(res, publicDir, 'index.html')) return;
      }

      sendJson(res, 404, { error: 'Resource not found.' });
    } catch (err) {
      sendError(res, err);
    }
  }

  const server = http.createServer((req, res) => {
    void handleRequest(req, res);
  });

  function close() {
    return new Promise((resolve) => {
      server.close(() => {
        try {
          db.close();
        } catch {
          // Ignore already-closed DB
        }
        resolve();
      });
    });
  }

  return { server, db, close };
}

module.exports = { createApp };
