package com.saiket.todo;

import java.util.List;
import java.util.Scanner;

/**
 * Interactive CLI entry point for Task 3: To-Do List Application.
 */
public class TodoApp {

    public static void main(String[] args) {
        TaskManager manager = new TaskManager();
        try (Scanner scanner = new Scanner(System.in)) {
            boolean running = true;
            while (running) {
                System.out.println("\n=== SaiKet Systems — To-Do List (Task 3) ===");
                System.out.println("1. Add Task");
                System.out.println("2. View All Tasks");
                System.out.println("3. View Pending Tasks");
                System.out.println("4. Mark Task Complete");
                System.out.println("5. Delete Task");
                System.out.println("0. Exit");
                System.out.print("Select option: ");

                String choice = scanner.nextLine().trim();
                try {
                    switch (choice) {
                        case "0" -> {
                            running = false;
                            System.out.println("Goodbye!");
                        }
                        case "1" -> {
                            System.out.print("Title: ");
                            String title = scanner.nextLine();
                            System.out.print("Description (optional): ");
                            String description = scanner.nextLine();
                            System.out.print("Priority (LOW / MEDIUM / HIGH): ");
                            TaskPriority priority = TaskPriority.fromInput(scanner.nextLine());
                            TaskItem created = manager.addTask(title, description, priority);
                            System.out.println("Created: " + created);
                        }
                        case "2" -> printTasks(manager.getAllTasks());
                        case "3" -> printTasks(manager.getTasksByStatus(TaskStatus.PENDING));
                        case "4" -> {
                            System.out.print("Task ID to complete: ");
                            long id = Long.parseLong(scanner.nextLine().trim());
                            TaskItem completed = manager.markComplete(id);
                            System.out.println("Completed: " + completed);
                        }
                        case "5" -> {
                            System.out.print("Task ID to delete: ");
                            long id = Long.parseLong(scanner.nextLine().trim());
                            manager.deleteTask(id);
                            System.out.println("Deleted task #" + id);
                        }
                        default -> System.out.println("Invalid selection. Choose 0-5.");
                    }
                } catch (IllegalArgumentException | TaskNotFoundException ex) {
                    System.out.println("Error: " + ex.getMessage());
                }
            }
        }
    }

    private static void printTasks(List<TaskItem> items) {
        if (items.isEmpty()) {
            System.out.println("No tasks found.");
            return;
        }
        items.forEach(System.out::println);
    }
}
