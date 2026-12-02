'use strict';

const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

function loadEnvFile(envPath) {
  if (!fs.existsSync(envPath)) {
    return;
  }
  const content = fs.readFileSync(envPath, 'utf8');
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) {
      continue;
    }
    const sep = line.indexOf('=');
    if (sep <= 0) {
      continue;
    }
    const key = line.slice(0, sep).trim();
    let value = line.slice(sep + 1).trim();
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1);
    }
    if (process.env[key] === undefined) {
      process.env[key] = value;
    }
  }
}

const platformRoot = path.resolve(__dirname, '..');
const workspaceRoot = path.resolve(platformRoot, '..');

loadEnvFile(path.join(platformRoot, '.env'));

const port = Number.parseInt(process.env.PORT || '3000', 10);
if (Number.isNaN(port) || port < 0 || port > 65535) {
  throw new Error(`Invalid PORT configuration: ${process.env.PORT}`);
}

const defaultSecret = crypto.randomBytes(32).toString('hex');

module.exports = {
  workspaceRoot,
  platformRoot,
  port,
  host: process.env.HOST || '127.0.0.1',
  nodeEnv: process.env.NODE_ENV || 'development',
  dbPath: process.env.DB_PATH
    ? path.resolve(platformRoot, process.env.DB_PATH)
    : path.join(platformRoot, 'data', 'axiom-workbench.sqlite'),
  sessionSecret: process.env.SESSION_SECRET || defaultSecret,
  sessionTtlMs: 1000 * 60 * 60 * 24 * 7,
  maxBodyBytes: 1024 * 1024,
};
