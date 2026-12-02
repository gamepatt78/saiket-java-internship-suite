package com.saiket.todo;

import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.concurrent.atomic.AtomicLong;

/**
 * Manages the in-memory list of TaskItem entities for Task 3.
 */
public class TaskManager {

    private final List<TaskItem> tasks = new ArrayList<>();
    private final AtomicLong sequence = new AtomicLong(1);

    public TaskItem addTask(String title, String description, TaskPriority priority) {
        TaskItem item = new TaskItem(sequence.getAndIncrement(), title, description, priority);
        tasks.add(item);
        return item;
    }

    public TaskItem markComplete(long id) {
        TaskItem item = findById(id);
        item.markComplete();
        return item;
    }

    public TaskItem markPending(long id) {
        TaskItem item = findById(id);
        item.markPending();
        return item;
    }

    public void deleteTask(long id) {
        TaskItem item = findById(id);
        tasks.remove(item);
    }

    public TaskItem findById(long id) {
        return tasks.stream()
                .filter(task -> task.getId() == id)
                .findFirst()
                .orElseThrow(() -> new TaskNotFoundException(id));
    }

    public List<TaskItem> getAllTasks() {
        return Collections.unmodifiableList(tasks);
    }

    public List<TaskItem> getTasksByStatus(TaskStatus status) {
        List<TaskItem> filtered = new ArrayList<>();
        for (TaskItem task : tasks) {
            if (task.getStatus() == status) {
                filtered.add(task);
            }
        }
        return filtered;
    }
}
