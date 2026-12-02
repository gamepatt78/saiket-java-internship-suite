# Task 3: To-Do List Application

Object-oriented task management system supporting task creation, priority levels (`LOW`, `MEDIUM`, `HIGH`), status filtering, keyword search, completion toggling, and deletion.

## Structure
- `java/com/saiket/todo/` — `TaskItem`, `TaskStatus`, `TaskPriority`, `TaskNotFoundException`, `TaskManager`, `TodoApp`, and `TaskManagerTest`.
- `web/todo.service.js` — Authenticated REST API (`/api/tasks/todos*`) backed by SQLite.
- `web/todo.view.js` — Lazy-loaded frontend To-Do Ledger module.

## Compile & Run Java CLI (JDK 17+)
```bash
javac -d out java/com/saiket/todo/*.java
java -cp out com.saiket.todo.TaskManagerTest
java -cp out com.saiket.todo.TodoApp
```
