package com.saiket.todo;

/**
 * Thrown when an operation references a non-existent task ID.
 */
public class TaskNotFoundException extends RuntimeException {

    public TaskNotFoundException(long id) {
        super("Task #" + id + " was not found.");
    }
}
