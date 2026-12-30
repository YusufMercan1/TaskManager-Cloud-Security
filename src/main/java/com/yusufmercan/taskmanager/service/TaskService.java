package com.yusufmercan.taskmanager.service;

import com.yusufmercan.taskmanager.dto.TaskRequest;
import com.yusufmercan.taskmanager.dto.TaskResponse;
import com.yusufmercan.taskmanager.entity.Task;
import com.yusufmercan.taskmanager.entity.User;
import com.yusufmercan.taskmanager.exception.ResourceNotFoundException;
import com.yusufmercan.taskmanager.repository.TaskRepository;
import com.yusufmercan.taskmanager.repository.UserRepository;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class TaskService {

    private final TaskRepository taskRepository;
    private final UserRepository userRepository;

    public TaskService(TaskRepository taskRepository, UserRepository userRepository) {
        this.taskRepository = taskRepository;
        this.userRepository = userRepository;
    }

    public TaskResponse createTask(TaskRequest request) {
        User user = getCurrentUser();
        Task task = new Task();
        task.setTitle(request.getTitle());
        task.setDescription(request.getDescription());
        task.setCompleted(request.isCompleted());
        task.setPriority(request.getPriority() == null ? "MEDIUM" : request.getPriority());
        task.setCategory(request.getCategory() == null || request.getCategory().isBlank() ? "Personal" : request.getCategory());
        task.setDueDate(request.getDueDate());
        task.setUser(user);
        return mapToResponse(taskRepository.save(task));
    }

    public List<TaskResponse> findAll() {
        User user = getCurrentUser();
        return taskRepository.findByUser(user).stream().map(this::mapToResponse).toList();
    }

    public TaskResponse findById(Long id) {
        User user = getCurrentUser();
        Task task = taskRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Task not found"));
        checkOwnership(task, user);
        return mapToResponse(task);
    }

    public TaskResponse updateTask(Long id, TaskRequest request) {
        User user = getCurrentUser();
        Task task = taskRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Task not found"));
        checkOwnership(task, user);
        task.setTitle(request.getTitle());
        task.setDescription(request.getDescription());
        task.setCompleted(request.isCompleted());
        task.setPriority(request.getPriority() == null ? "MEDIUM" : request.getPriority());
        task.setCategory(request.getCategory() == null || request.getCategory().isBlank() ? "Personal" : request.getCategory());
        task.setDueDate(request.getDueDate());
        return mapToResponse(taskRepository.save(task));
    }

    public void deleteTaskById(Long id) {
        User user = getCurrentUser();
        Task task = taskRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Task not found"));
        checkOwnership(task, user);
        taskRepository.delete(task);
    }

    private User getCurrentUser() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication == null || !authentication.isAuthenticated()
                || authentication.getName() == null || authentication.getName().isBlank()
                || "anonymousUser".equals(authentication.getPrincipal())) {
            throw new ResourceNotFoundException("User not found");
        }

        return userRepository.findByEmail(authentication.getName())
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));
    }

    private void checkOwnership(Task task, User user) {
        if (task.getUser() == null || task.getUser().getId() == null
                || !task.getUser().getId().equals(user.getId())) {
            throw new ResourceNotFoundException("Task not found");
        }
    }

    private TaskResponse mapToResponse(Task task) {
        TaskResponse response = new TaskResponse();
        response.setId(task.getId());
        response.setTitle(task.getTitle());
        response.setDescription(task.getDescription());
        response.setCompleted(task.isCompleted());
        response.setPriority(task.getPriority() == null ? "MEDIUM" : task.getPriority());
        response.setCategory(task.getCategory() == null ? "Personal" : task.getCategory());
        response.setDueDate(task.getDueDate());
        return response;
    }
}
