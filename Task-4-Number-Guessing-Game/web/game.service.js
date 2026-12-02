'use strict';

const crypto = require('node:crypto');

const DIFFICULTIES = {
  EASY: { min: 1, max: 50, label: 'Easy (1–50)' },
  STANDARD: { min: 1, max: 100, label: 'Standard (1–100)' },
  HARD: { min: 1, max: 500, label: 'Hard (1–500)' },
};

function createGameService({ db, auth, AppError }) {
  return {
    async handle(req, res, pathname, readJsonBody, sendJson) {
      if (req.method === 'POST' && pathname === '/api/tasks/game/start') {
        const body = await readJsonBody(req);
        const key = String(body.difficulty || 'STANDARD').trim().toUpperCase();
        const bounds = DIFFICULTIES[key];
        if (!bounds) {
          throw new AppError(400, 'Difficulty must be EASY, STANDARD, or HARD.', 'VALIDATION_ERROR');
        }

        const owner = auth.resolveOwnerContext(req);
        const target = crypto.randomInt(bounds.min, bounds.max + 1);
        const id = crypto.randomUUID();
        const now = new Date().toISOString();

        db.prepare(
          `INSERT INTO guessing_games (id, owner_key, min_val, max_val, target, attempts, guesses_json, solved, created_at)
           VALUES (?, ?, ?, ?, ?, 0, '[]', 0, ?)`
        ).run(id, owner.ownerKey, bounds.min, bounds.max, target, now);

        const headers = owner.setCookie ? { 'Set-Cookie': owner.setCookie } : {};
        sendJson(
          res,
          201,
          {
            game: {
              id,
              difficulty: key,
              min: bounds.min,
              max: bounds.max,
              attempts: 0,
              guesses: [],
              solved: false,
            },
          },
          headers
        );
        return true;
      }

      const guessMatch = /^\/api\/tasks\/game\/([a-f0-9-]+)\/guess$/.exec(pathname);
      if (req.method === 'POST' && guessMatch) {
        const gameId = guessMatch[1];
        const owner = auth.resolveOwnerContext(req);
        const row = db
          .prepare('SELECT * FROM guessing_games WHERE id = ? AND owner_key = ?')
          .get(gameId, owner.ownerKey);

        if (!row) {
          throw new AppError(404, 'Game session not found. Start a new round.', 'NOT_FOUND');
        }
        if (row.solved === 1) {
          throw new AppError(400, 'This round is already solved. Start a new round.', 'GAME_ALREADY_SOLVED');
        }

        const body = await readJsonBody(req);
        const guess = Number(body.guess);
        if (!Number.isInteger(guess)) {
          throw new AppError(400, 'Guess must be a whole integer.', 'VALIDATION_ERROR');
        }
        if (guess < row.min_val || guess > row.max_val) {
          throw new AppError(
            400,
            `Guess must be between ${row.min_val} and ${row.max_val}.`,
            'OUT_OF_RANGE'
          );
        }

        const guesses = JSON.parse(row.guesses_json);
        let outcome = 'CORRECT';
        if (guess < row.target) outcome = 'TOO_LOW';
        else if (guess > row.target) outcome = 'TOO_HIGH';

        guesses.push({ guess, outcome });
        const attempts = guesses.length;
        const solved = outcome === 'CORRECT' ? 1 : 0;
        const solvedAt = solved ? new Date().toISOString() : null;

        db.prepare(
          `UPDATE guessing_games
           SET attempts = ?, guesses_json = ?, solved = ?, solved_at = ?
           WHERE id = ?`
        ).run(attempts, JSON.stringify(guesses), solved, solvedAt, gameId);

        const headers = owner.setCookie ? { 'Set-Cookie': owner.setCookie } : {};
        sendJson(
          res,
          200,
          {
            outcome,
            attempts,
            guesses,
            solved: Boolean(solved),
            target: solved ? row.target : undefined,
          },
          headers
        );
        return true;
      }

      if (req.method === 'GET' && pathname === '/api/tasks/game/stats') {
        const owner = auth.resolveOwnerContext(req);
        const recent = db
          .prepare(
            `SELECT id, min_val AS min, max_val AS max, attempts, solved, created_at AS createdAt, solved_at AS solvedAt
             FROM guessing_games
             WHERE owner_key = ? AND solved = 1
             ORDER BY solved_at DESC
             LIMIT 10`
          )
          .all(owner.ownerKey);

        const bestRow = db
          .prepare(
            `SELECT MIN(attempts) AS bestAttempts, COUNT(*) AS gamesWon
             FROM guessing_games
             WHERE owner_key = ? AND solved = 1`
          )
          .get(owner.ownerKey);

        const headers = owner.setCookie ? { 'Set-Cookie': owner.setCookie } : {};
        sendJson(
          res,
          200,
          {
            gamesWon: bestRow.gamesWon || 0,
            bestAttempts: bestRow.bestAttempts || null,
            recentWins: recent,
          },
          headers
        );
        return true;
      }

      return false;
    },
  };
}

module.exports = { createGameService };
