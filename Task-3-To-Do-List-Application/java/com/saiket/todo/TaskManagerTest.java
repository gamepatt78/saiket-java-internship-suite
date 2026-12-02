package com.saiket.todo;

/**
 * Self-contained unit test suite for TaskManager.
 */
public class TaskManagerTest {

    public static void main(String[] args) {
        TaskManager manager = new TaskManager();

        TaskItem first = manager.addTask("Write unit tests", "Cover Task 3 edge cases", TaskPriority.HIGH);
        TaskItem second = manager.addTask("Refactor CLI", "", TaskPriority.LOW);

        if (manager.getAllTasks().size() != 2) {
            throw new AssertionError("Expected 2 tasks");
        }
        if (first.getStatus() != TaskStatus.PENDING) {
            throw new AssertionError("New task should start as PENDING");
        }

        manager.markComplete(first.getId());
        if (first.getStatus() != TaskStatus.COMPLETED || first.getCompletedAt() == null) {
            throw new AssertionError("Task should be marked COMPLETED with timestamp");
        }
        if (manager.getTasksByStatus(TaskStatus.PENDING).size() != 1) {
            throw new AssertionError("Expected 1 pending task");
        }

        manager.deleteTask(second.getId());
        if (manager.getAllTasks().size() != 1) {
            throw new AssertionError("Expected 1 task remaining after delete");
        }

        try {
            manager.markComplete(999);
            throw new AssertionError("Expected TaskNotFoundException");
        } catch (TaskNotFoundException expected) {
            // Expected
        }

        System.out.println("All TaskManagerTest assertions passed.");
    }
}
