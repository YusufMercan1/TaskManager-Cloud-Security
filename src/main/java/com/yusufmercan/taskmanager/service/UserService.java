package com.yusufmercan.taskmanager.service;

import com.yusufmercan.taskmanager.dto.UserRequest;
import com.yusufmercan.taskmanager.dto.UserResponse;
import com.yusufmercan.taskmanager.entity.User;
import com.yusufmercan.taskmanager.exception.ResourceNotFoundException;
import com.yusufmercan.taskmanager.exception.EmailAlreadyExistsException;
import com.yusufmercan.taskmanager.repository.UserRepository;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.nio.charset.StandardCharsets;
import java.util.Locale;

@Service
public class UserService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    public UserService(UserRepository userRepository, PasswordEncoder passwordEncoder) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
    }

    public UserResponse createUser(UserRequest request) {
        String email = request.getEmail().trim().toLowerCase(Locale.ROOT);

        // Kontrollera om e-postadressen redan finns
        if (userRepository.findByEmail(email).isPresent()) {
            throw new EmailAlreadyExistsException();
        }

        // Kontrollera lösenordet
        String password = request.getPassword();

        if (password == null || password.isBlank()) {
            throw new IllegalArgumentException("Password is required");
        }

        if (password.getBytes(StandardCharsets.UTF_8).length > 72) {
            throw new IllegalArgumentException("Password must not exceed 72 UTF-8 bytes");
        }

        // Skapa användaren
        User user = new User();
        user.setFirstName(request.getFirstName().trim());
        user.setLastName(request.getLastName().trim());
        user.setEmail(email);

        // Hasha lösenordet med BCrypt
        user.setPassword(passwordEncoder.encode(password));

        // Spara användaren
        return mapToResponse(userRepository.save(user));
    }

    public UserResponse getCurrentUserProfile() {
        return mapToResponse(getCurrentUser());
    }

    public void deleteCurrentUser() {
        userRepository.delete(getCurrentUser());
        SecurityContextHolder.clearContext();
    }

    private User getCurrentUser() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();

        if (authentication == null
                || !authentication.isAuthenticated()
                || "anonymousUser".equals(authentication.getPrincipal())) {
            throw new ResourceNotFoundException("User not found");
        }

        return userRepository.findByEmail(authentication.getName())
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));
    }

    private UserResponse mapToResponse(User user) {
        UserResponse response = new UserResponse();
        response.setId(user.getId());
        response.setFirstName(user.getFirstName());
        response.setLastName(user.getLastName());
        response.setEmail(user.getEmail());
        return response;
    }
}