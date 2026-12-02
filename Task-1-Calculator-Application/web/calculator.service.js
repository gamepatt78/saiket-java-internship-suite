'use strict';

function createCalculatorService({ db, auth, AppError }) {
  function validateNumber(val, label) {
    if (typeof val !== 'number' || !Number.isFinite(val)) {
      throw new AppError(400, `${label} must be a valid finite number.`, 'INVALID_NUMBER');
    }
    return val;
  }

  function evaluateOperation(operator, a, b) {
    const op = typeof operator === 'string' ? operator.trim().toLowerCase() : '';
    const numA = validateNumber(Number(a), 'First operand');

    if (op === 'sqrt') {
      if (numA < 0) {
        throw new AppError(400, 'Cannot compute square root of a negative number.', 'INVALID_OPERATION');
      }
      const result = Math.sqrt(numA);
      return {
        operator: 'sqrt',
        operandA: numA,
        operandB: null,
        expression: `sqrt(${numA})`,
        result,
      };
    }

    const numB = validateNumber(Number(b), 'Second operand');
    let result;
    let symbol = op;

    switch (op) {
      case '+':
      case 'add':
        symbol = '+';
        result = numA + numB;
        break;
      case '-':
      case 'sub':
      case 'subtract':
        symbol = '-';
        result = numA - numB;
        break;
      case '*':
      case 'x':
      case 'mul':
      case 'multiply':
        symbol = '*';
        result = numA * numB;
        break;
      case '/':
      case 'div':
      case 'divide':
        symbol = '/';
        if (numB === 0) {
          throw new AppError(400, 'Cannot divide by zero.', 'DIVISION_BY_ZERO');
        }
        result = numA / numB;
        break;
      case '%':
      case 'mod':
      case 'modulo':
        symbol = '%';
        if (numB === 0) {
          throw new AppError(400, 'Cannot compute modulo by zero.', 'DIVISION_BY_ZERO');
        }
        result = numA % numB;
        break;
      case '^':
      case 'pow':
      case 'power':
        symbol = '^';
        result = Math.pow(numA, numB);
        break;
      default:
        throw new AppError(400, `Unsupported operator: ${operator}`, 'INVALID_OPERATION');
    }

    if (!Number.isFinite(result)) {
      throw new AppError(400, 'Result is undefined or exceeds numeric precision.', 'MATH_OVERFLOW');
    }

    const normalized = result === 0 ? 0 : Number(result.toPrecision(12));
    return {
      operator: symbol,
      operandA: numA,
      operandB: numB,
      expression: `${numA} ${symbol} ${numB}`,
      result: normalized,
    };
  }

  return {
    async handle(req, res, pathname, readJsonBody, sendJson) {
      if (req.method === 'POST' && pathname === '/api/tasks/calculator/evaluate') {
        const body = await readJsonBody(req);
        if (body.a === undefined || body.a === '' || body.a === null) {
          throw new AppError(400, 'First operand is required.', 'VALIDATION_ERROR');
        }
        if (String(body.operator).toLowerCase() !== 'sqrt' && (body.b === undefined || body.b === '' || body.b === null)) {
          throw new AppError(400, 'Second operand is required.', 'VALIDATION_ERROR');
        }

        const calc = evaluateOperation(body.operator, Number(body.a), body.b !== undefined ? Number(body.b) : undefined);
        const user = auth.getAuthenticatedUser(req);
        let savedId = null;
        const createdAt = new Date().toISOString();

        if (user) {
          const info = db
            .prepare(
              `INSERT INTO calculator_history (user_id, expression, operator, operand_a, operand_b, result, created_at)
               VALUES (?, ?, ?, ?, ?, ?, ?)`
            )
            .run(user.id, calc.expression, calc.operator, calc.operandA, calc.operandB, calc.result, createdAt);
          savedId = Number(info.lastInsertRowid);
        }

        sendJson(res, 200, { ...calc, id: savedId, createdAt, persisted: Boolean(user) });
        return true;
      }

      if (req.method === 'GET' && pathname === '/api/tasks/calculator/history') {
        const user = auth.getAuthenticatedUser(req);
        if (!user) {
          sendJson(res, 200, { history: [], persisted: false });
          return true;
        }
        const history = db
          .prepare(
            `SELECT id, expression, operator, operand_a AS operandA, operand_b AS operandB, result, created_at AS createdAt
             FROM calculator_history
             WHERE user_id = ?
             ORDER BY id DESC
             LIMIT 25`
          )
          .all(user.id);
        sendJson(res, 200, { history, persisted: true });
        return true;
      }

      if (req.method === 'DELETE' && pathname === '/api/tasks/calculator/history') {
        const user = auth.requireUser(req);
        db.prepare('DELETE FROM calculator_history WHERE user_id = ?').run(user.id);
        sendJson(res, 200, { cleared: true });
        return true;
      }

      return false;
    },
  };
}

module.exports = { createCalculatorService };
