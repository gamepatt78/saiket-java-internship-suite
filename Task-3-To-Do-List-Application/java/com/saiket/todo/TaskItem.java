package com.saiket.todo;

import java.time.Instant;
import java.util.Objects;

/**
 * OOP model representing an individual To-Do item.
 */
public class TaskItem {

    private final long id;
    private String title;
    private String description;
    private TaskPriority priority;
    private TaskStatus status;
    private final Instant createdAt;
    private Instant completedAt;

    public TaskItem(long id, String title, String description, TaskPriority priority) {
        if (title == null || title.isBlank()) {
            throw new IllegalArgumentException("Task title cannot be empty.");
        }
        this.id = id;
        this.title = title.trim();
        this.description = description == null ? "" : description.trim();
        this.priority = Objects.requireNonNullElse(priority, TaskPriority.MEDIUM);
        this.status = TaskStatus.PENDING;
        this.createdAt = Instant.now();
    }

    public long getId() {
        return id;
    }

    public String getTitle() {
        return title;
    }

    public void setTitle(String title) {
        if (title == null || title.isBlank()) {
            throw new IllegalArgumentException("Task title cannot be empty.");
        }
        this.title = title.trim();
    }

    public String getDescription() {
        return description;
    }

    public void setDescription(String description) {
        this.description = description == null ? "" : description.trim();
    }

    public TaskPriority getPriority() {
        return priority;
    }

    public void setPriority(TaskPriority priority) {
        this.priority = Objects.requireNonNullElse(priority, TaskPriority.MEDIUM);
    }

    public TaskStatus getStatus() {
        return status;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public Instant getCompletedAt() {
        return completedAt;
    }

    public void markComplete() {
        this.status = TaskStatus.COMPLETED;
        this.completedAt = Instant.now();
    }

    public void markPending() {
        this.status = TaskStatus.PENDING;
        this.completedAt = null;
    }

    @Override
    public String toString() {
        String marker = status == TaskStatus.COMPLETED ? "[x]" : "[ ]";
        return String.format("#%d %s (%s) %s%s",
                id,
                marker,
                priority,
                title,
                description.isEmpty() ? "" : " — " + description);
    }
}
