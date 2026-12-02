'use strict';

const VALID_PRIORITIES = new Set(['LOW', 'MEDIUM', 'HIGH']);
const VALID_STATUSES = new Set(['PENDING', 'COMPLETED']);

function createTodoService({ db, auth, AppError }) {
  function mapRow(row) {
    return {
      id: row.id,
      title: row.title,
      description: row.description,
      priority: row.priority,
      status: row.status,
      dueDate: row.due_date,
      createdAt: row.created_at,
      completedAt: row.completed_at,
    };
  }

  return {
    async handle(req, res, pathname, urlObj, readJsonBody, sendJson) {
      if (req.method === 'GET' && pathname === '/api/tasks/todos') {
        const user = auth.requireUser(req);
        const statusFilter = (urlObj.searchParams.get('status') || '').toUpperCase();
        const search = (urlObj.searchParams.get('q') || '').trim().toLowerCase();

        let rows = db
          .prepare(
            `SELECT id, title, description, priority, status, due_date, created_at, completed_at
             FROM todos
             WHERE user_id = ?
             ORDER BY CASE status WHEN 'PENDING' THEN 0 ELSE 1 END, id DESC`
          )
          .all(user.id);

        if (VALID_STATUSES.has(statusFilter)) {
          rows = rows.filter((r) => r.status === statusFilter);
        }
        if (search) {
          rows = rows.filter(
            (r) => r.title.toLowerCase().includes(search) || r.description.toLowerCase().includes(search)
          );
        }

        const counts = db
          .prepare(
            `SELECT
               COUNT(*) AS total,
               SUM(CASE WHEN status = 'PENDING' THEN 1 ELSE 0 END) AS pending,
               SUM(CASE WHEN status = 'COMPLETED' THEN 1 ELSE 0 END) AS completed
             FROM todos
             WHERE user_id = ?`
          )
          .get(user.id);

        sendJson(res, 200, {
          tasks: rows.map(mapRow),
          summary: {
            total: counts.total || 0,
            pending: counts.pending || 0,
            completed: counts.completed || 0,
          },
        });
        return true;
      }

      if (req.method === 'POST' && pathname === '/api/tasks/todos') {
        const user = auth.requireUser(req);
        const body = await readJsonBody(req);
        const title = typeof body.title === 'string' ? body.title.trim() : '';
        const description = typeof body.description === 'string' ? body.description.trim() : '';
        const priority = typeof body.priority === 'string' ? body.priority.trim().toUpperCase() : 'MEDIUM';
        const dueDate = typeof body.dueDate === 'string' && body.dueDate.trim() ? body.dueDate.trim() : null;

        if (title.length < 1 || title.length > 140) {
          throw new AppError(400, 'Task title must be between 1 and 140 characters.', 'VALIDATION_ERROR');
        }
        if (description.length > 1000) {
          throw new AppError(400, 'Description cannot exceed 1000 characters.', 'VALIDATION_ERROR');
        }
        if (!VALID_PRIORITIES.has(priority)) {
          throw new AppError(400, 'Priority must be LOW, MEDIUM, or HIGH.', 'VALIDATION_ERROR');
        }
        if (dueDate && !/^\d{4}-\d{2}-\d{2}$/.test(dueDate)) {
          throw new AppError(400, 'Due date must use YYYY-MM-DD format.', 'VALIDATION_ERROR');
        }

        const now = new Date().toISOString();
        const info = db
          .prepare(
            `INSERT INTO todos (user_id, title, description, priority, status, due_date, created_at)
             VALUES (?, ?, ?, ?, 'PENDING', ?, ?)`
          )
          .run(user.id, title, description, priority, dueDate, now);

        const created = db
          .prepare('SELECT id, title, description, priority, status, due_date, created_at, completed_at FROM todos WHERE id = ?')
          .get(Number(info.lastInsertRowid));

        sendJson(res, 201, { task: mapRow(created) });
        return true;
      }

      const itemMatch = /^\/api\/tasks\/todos\/(\d+)$/.exec(pathname);
      if (itemMatch) {
        const user = auth.requireUser(req);
        const taskId = Number.parseInt(itemMatch[1], 10);
        const existing = db
          .prepare('SELECT * FROM todos WHERE id = ? AND user_id = ?')
          .get(taskId, user.id);

        if (!existing) {
          throw new AppError(404, `Task #${taskId} not found.`, 'NOT_FOUND');
        }

        if (req.method === 'PATCH') {
          const body = await readJsonBody(req);
          let title = existing.title;
          let description = existing.description;
          let priority = existing.priority;
          let status = existing.status;
          let completedAt = existing.completed_at;

          if (body.title !== undefined) {
            const nextTitle = typeof body.title === 'string' ? body.title.trim() : '';
            if (nextTitle.length < 1 || nextTitle.length > 140) {
              throw new AppError(400, 'Task title must be between 1 and 140 characters.', 'VALIDATION_ERROR');
            }
            title = nextTitle;
          }
          if (body.description !== undefined) {
            description = typeof body.description === 'string' ? body.description.trim().slice(0, 1000) : '';
          }
          if (body.priority !== undefined) {
            const nextPriority = String(body.priority).trim().toUpperCase();
            if (!VALID_PRIORITIES.has(nextPriority)) {
              throw new AppError(400, 'Priority must be LOW, MEDIUM, or HIGH.', 'VALIDATION_ERROR');
            }
            priority = nextPriority;
          }
          if (body.status !== undefined) {
            const nextStatus = String(body.status).trim().toUpperCase();
            if (!VALID_STATUSES.has(nextStatus)) {
              throw new AppError(400, 'Status must be PENDING or COMPLETED.', 'VALIDATION_ERROR');
            }
            status = nextStatus;
            completedAt = status === 'COMPLETED' ? new Date().toISOString() : null;
          }

          db.prepare(
            `UPDATE todos
             SET title = ?, description = ?, priority = ?, status = ?, completed_at = ?
             WHERE id = ? AND user_id = ?`
          ).run(title, description, priority, status, completedAt, taskId, user.id);

          const updated = db
            .prepare('SELECT id, title, description, priority, status, due_date, created_at, completed_at FROM todos WHERE id = ?')
            .get(taskId);
          sendJson(res, 200, { task: mapRow(updated) });
          return true;
        }

        if (req.method === 'DELETE') {
          db.prepare('DELETE FROM todos WHERE id = ? AND user_id = ?').run(taskId, user.id);
          sendJson(res, 200, { deleted: true, id: taskId });
          return true;
        }
      }

      return false;
    },
  };
}

module.exports = { createTodoService };
