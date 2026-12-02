'use strict';

const crypto = require('node:crypto');
const { AppError, parseCookies } = require('./http-utils');

const SESSION_COOKIE = 'axiom_sid';
const GUEST_COOKIE = 'axiom_gid';

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyPassword(password, storedHash) {
  const parts = String(storedHash).split(':');
  if (parts.length !== 2) {
    return false;
  }
  const [salt, expectedHex] = parts;
  const actual = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(expectedHex, 'hex');
  if (actual.length !== expected.length) {
    return false;
  }
  return crypto.timingSafeEqual(actual, expected);
}

function hashToken(rawToken, secret) {
  return crypto.createHmac('sha256', secret).update(rawToken).digest('hex');
}

function buildCookieHeader(name, value, maxAgeSeconds, isProd) {
  const parts = [
    `${name}=${encodeURIComponent(value)}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    `Max-Age=${maxAgeSeconds}`,
  ];
  if (isProd) {
    parts.push('Secure');
  }
  return parts.join('; ');
}

function createAuthService(db, config) {
  const isProd = config.nodeEnv === 'production';

  function register({ name, email, password }) {
    const cleanName = typeof name === 'string' ? name.trim() : '';
    const cleanEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
    const rawPassword = typeof password === 'string' ? password : '';

    if (cleanName.length < 2 || cleanName.length > 80) {
      throw new AppError(400, 'Name must be between 2 and 80 characters.', 'VALIDATION_ERROR');
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      throw new AppError(400, 'Please enter a valid email address.', 'VALIDATION_ERROR');
    }
    if (rawPassword.length < 8 || rawPassword.length > 128) {
      throw new AppError(400, 'Password must be between 8 and 128 characters.', 'VALIDATION_ERROR');
    }

    const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(cleanEmail);
    if (existing) {
      throw new AppError(409, 'An account with this email already exists.', 'EMAIL_EXISTS');
    }

    const now = new Date().toISOString();
    const passwordHash = hashPassword(rawPassword);
    const result = db
      .prepare('INSERT INTO users (name, email, password_hash, created_at) VALUES (?, ?, ?, ?)')
      .run(cleanName, cleanEmail, passwordHash, now);

    const user = {
      id: Number(result.lastInsertRowid),
      name: cleanName,
      email: cleanEmail,
      createdAt: now,
    };
    const cookie = createSession(user.id);
    return { user, cookie };
  }

  function login({ email, password }) {
    const cleanEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
    const rawPassword = typeof password === 'string' ? password : '';

    if (!cleanEmail || !rawPassword) {
      throw new AppError(400, 'Email and password are required.', 'VALIDATION_ERROR');
    }

    const row = db
      .prepare('SELECT id, name, email, password_hash, created_at FROM users WHERE email = ?')
      .get(cleanEmail);

    if (!row || !verifyPassword(rawPassword, row.password_hash)) {
      throw new AppError(401, 'Invalid email or password.', 'INVALID_CREDENTIALS');
    }

    const user = {
      id: row.id,
      name: row.name,
      email: row.email,
      createdAt: row.created_at,
    };
    const cookie = createSession(user.id);
    return { user, cookie };
  }

  function createSession(userId) {
    const rawToken = crypto.randomBytes(32).toString('hex');
    const tokenHash = hashToken(rawToken, config.sessionSecret);
    const now = Date.now();
    const expiresAt = new Date(now + config.sessionTtlMs).toISOString();

    db.prepare('INSERT INTO sessions (token_hash, user_id, expires_at, created_at) VALUES (?, ?, ?, ?)').run(
      tokenHash,
      userId,
      expiresAt,
      new Date(now).toISOString()
    );

    return buildCookieHeader(SESSION_COOKIE, rawToken, Math.floor(config.sessionTtlMs / 1000), isProd);
  }

  function logout(req) {
    const cookies = parseCookies(req);
    const rawToken = cookies[SESSION_COOKIE];
    if (rawToken) {
      const tokenHash = hashToken(rawToken, config.sessionSecret);
      db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(tokenHash);
    }
    return buildCookieHeader(SESSION_COOKIE, '', 0, isProd);
  }

  function getAuthenticatedUser(req) {
    const cookies = parseCookies(req);
    const rawToken = cookies[SESSION_COOKIE];
    if (!rawToken) {
      return null;
    }

    const tokenHash = hashToken(rawToken, config.sessionSecret);
    const row = db
      .prepare(
        `SELECT u.id, u.name, u.email, u.created_at, s.expires_at
         FROM sessions s
         JOIN users u ON u.id = s.user_id
         WHERE s.token_hash = ?`
      )
      .get(tokenHash);

    if (!row) {
      return null;
    }

    if (Date.parse(row.expires_at) <= Date.now()) {
      db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(tokenHash);
      return null;
    }

    return {
      id: row.id,
      name: row.name,
      email: row.email,
      createdAt: row.created_at,
    };
  }

  function requireUser(req) {
    const user = getAuthenticatedUser(req);
    if (!user) {
      throw new AppError(401, 'Authentication required. Please sign in to continue.', 'UNAUTHORIZED');
    }
    return user;
  }

  function resolveOwnerContext(req) {
    const user = getAuthenticatedUser(req);
    if (user) {
      return { ownerKey: `user:${user.id}`, user, setCookie: null };
    }
    const cookies = parseCookies(req);
    let guestId = cookies[GUEST_COOKIE];
    let setCookie = null;
    if (!guestId || !/^[a-f0-9]{32}$/.test(guestId)) {
      guestId = crypto.randomBytes(16).toString('hex');
      setCookie = buildCookieHeader(GUEST_COOKIE, guestId, 60 * 60 * 24 * 30, isProd);
    }
    return { ownerKey: `guest:${guestId}`, user: null, setCookie };
  }

  return {
    register,
    login,
    logout,
    getAuthenticatedUser,
    requireUser,
    resolveOwnerContext,
  };
}

module.exports = { createAuthService };
