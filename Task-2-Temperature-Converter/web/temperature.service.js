'use strict';

const SCALES = {
  CELSIUS: { label: 'Celsius', symbol: '°C' },
  FAHRENHEIT: { label: 'Fahrenheit', symbol: '°F' },
  KELVIN: { label: 'Kelvin', symbol: 'K' },
};

function createTemperatureService({ db, auth, AppError }) {
  function parseScale(raw) {
    if (typeof raw !== 'string' || !raw.trim()) {
      throw new AppError(400, 'Temperature scale is required.', 'VALIDATION_ERROR');
    }
    const key = raw.trim().toUpperCase();
    if (key === 'C' || key === 'CELSIUS') return 'CELSIUS';
    if (key === 'F' || key === 'FAHRENHEIT') return 'FAHRENHEIT';
    if (key === 'K' || key === 'KELVIN') return 'KELVIN';
    throw new AppError(400, `Unsupported temperature scale: ${raw}`, 'INVALID_SCALE');
  }

  function toCelsius(value, from) {
    if (from === 'CELSIUS') return value;
    if (from === 'FAHRENHEIT') return ((value - 32) * 5) / 9;
    return value - 273.15;
  }

  function fromCelsius(celsius, to) {
    if (to === 'CELSIUS') return celsius;
    if (to === 'FAHRENHEIT') return (celsius * 9) / 5 + 32;
    return celsius + 273.15;
  }

  function describeFormula(from, to) {
    if (from === to) return 'Identity (input = output)';
    const key = `${from}->${to}`;
    const map = {
      'CELSIUS->FAHRENHEIT': '(°C × 9/5) + 32',
      'FAHRENHEIT->CELSIUS': '(°F − 32) × 5/9',
      'CELSIUS->KELVIN': '°C + 273.15',
      'KELVIN->CELSIUS': 'K − 273.15',
      'FAHRENHEIT->KELVIN': '((°F − 32) × 5/9) + 273.15',
      'KELVIN->FAHRENHEIT': '((K − 273.15) × 9/5) + 32',
    };
    return map[key] || '';
  }

  function convertTemperature(rawValue, rawFrom, rawTo) {
    const value = Number(rawValue);
    if (rawValue === '' || rawValue === null || rawValue === undefined || !Number.isFinite(value)) {
      throw new AppError(400, 'Temperature value must be a valid finite number.', 'VALIDATION_ERROR');
    }
    const from = parseScale(rawFrom);
    const to = parseScale(rawTo);

    const celsius = toCelsius(value, from);
    if (celsius < -273.15 - 1e-9) {
      throw new AppError(
        400,
        `Temperature ${value} ${SCALES[from].symbol} is below physical absolute zero (-273.15 °C).`,
        'BELOW_ABSOLUTE_ZERO'
      );
    }

    const round2 = (n) => Math.round(n * 10000) / 10000;
    const output = round2(fromCelsius(celsius, to));

    return {
      inputValue: value,
      fromScale: from,
      toScale: to,
      fromSymbol: SCALES[from].symbol,
      toSymbol: SCALES[to].symbol,
      outputValue: output,
      formula: describeFormula(from, to),
      equivalents: {
        celsius: round2(celsius),
        fahrenheit: round2(fromCelsius(celsius, 'FAHRENHEIT')),
        kelvin: round2(fromCelsius(celsius, 'KELVIN')),
      },
    };
  }

  return {
    async handle(req, res, pathname, readJsonBody, sendJson) {
      if (req.method === 'POST' && pathname === '/api/tasks/temperature/convert') {
        const body = await readJsonBody(req);
        const conversion = convertTemperature(body.value, body.from, body.to);
        const user = auth.getAuthenticatedUser(req);
        const createdAt = new Date().toISOString();
        let savedId = null;

        if (user) {
          const info = db
            .prepare(
              `INSERT INTO temperature_history (user_id, input_value, from_scale, to_scale, output_value, created_at)
               VALUES (?, ?, ?, ?, ?, ?)`
            )
            .run(user.id, conversion.inputValue, conversion.fromScale, conversion.toScale, conversion.outputValue, createdAt);
          savedId = Number(info.lastInsertRowid);
        }

        sendJson(res, 200, { ...conversion, id: savedId, createdAt, persisted: Boolean(user) });
        return true;
      }

      if (req.method === 'GET' && pathname === '/api/tasks/temperature/history') {
        const user = auth.getAuthenticatedUser(req);
        if (!user) {
          sendJson(res, 200, { history: [], persisted: false });
          return true;
        }
        const history = db
          .prepare(
            `SELECT id, input_value AS inputValue, from_scale AS fromScale, to_scale AS toScale,
                    output_value AS outputValue, created_at AS createdAt
             FROM temperature_history
             WHERE user_id = ?
             ORDER BY id DESC
             LIMIT 25`
          )
          .all(user.id);
        sendJson(res, 200, { history, persisted: true });
        return true;
      }

      if (req.method === 'DELETE' && pathname === '/api/tasks/temperature/history') {
        const user = auth.requireUser(req);
        db.prepare('DELETE FROM temperature_history WHERE user_id = ?').run(user.id);
        sendJson(res, 200, { cleared: true });
        return true;
      }

      return false;
    },
  };
}

module.exports = { createTemperatureService };
