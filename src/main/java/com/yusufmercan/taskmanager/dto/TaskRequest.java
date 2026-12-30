package com.yusufmercan.taskmanager.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class TaskRequest {

    @NotBlank(message = "Title is required")
    @Size(max = 150, message = "Title must be at most 150 characters")
    private String title;

    @Size(max = 2000, message = "Description must be at most 2000 characters")
    private String description;

    private boolean completed;

    @jakarta.validation.constraints.Pattern(regexp = "LOW|MEDIUM|HIGH|CRITICAL", message = "Invalid priority")
    private String priority = "MEDIUM";

    @Size(max = 40, message = "Category must be at most 40 characters")
    private String category = "Personal";

    private java.time.LocalDate dueDate;
}
