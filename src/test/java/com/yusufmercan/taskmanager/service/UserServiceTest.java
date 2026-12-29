package com.yusufmercan.taskmanager.service;

import com.yusufmercan.taskmanager.dto.UserRequest;
import com.yusufmercan.taskmanager.entity.User;
import com.yusufmercan.taskmanager.exception.EmailAlreadyExistsException;
import com.yusufmercan.taskmanager.repository.UserRepository;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.password.PasswordEncoder;
import java.util.Optional;
import java.util.List;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class UserServiceTest {
    @Mock UserRepository userRepository;
    @Mock PasswordEncoder passwordEncoder;
    @InjectMocks UserService userService;

    @AfterEach void clearSecurityContext() { SecurityContextHolder.clearContext(); }

    @Test void createUserHashesPasswordAndNormalizesEmail() {
        UserRequest request = new UserRequest();
        request.setFirstName("Test"); request.setLastName("User");
        request.setEmail(" TEST@Example.com "); request.setPassword("a-very-long-password");
        User saved = new User(); saved.setId(1L); saved.setFirstName("Test");
        saved.setLastName("User"); saved.setEmail("test@example.com"); saved.setPassword("bcrypt-hash");
        when(userRepository.findByEmail("test@example.com")).thenReturn(Optional.empty());
        when(passwordEncoder.encode(request.getPassword())).thenReturn("bcrypt-hash");
        when(userRepository.save(any(User.class))).thenReturn(saved);
        var response = userService.createUser(request);
        assertEquals("test@example.com", response.getEmail());
        verify(passwordEncoder).encode(request.getPassword());
        verify(userRepository).save(argThat(u -> "test@example.com".equals(u.getEmail()) && "bcrypt-hash".equals(u.getPassword())));
    }

    @Test void createUserRejectsDuplicateEmail() {
        UserRequest request = new UserRequest(); request.setEmail("test@example.com");
        when(userRepository.findByEmail("test@example.com")).thenReturn(Optional.of(new User()));
        assertThrows(EmailAlreadyExistsException.class, () -> userService.createUser(request));
        verify(userRepository, never()).save(any());
        verify(passwordEncoder, never()).encode(any());
    }

    @Test void profileReturnsOnlyAuthenticatedUsersProfile() {
        User user = new User(); user.setId(7L); user.setEmail("me@example.com");
        user.setFirstName("Me"); user.setLastName("User");
        SecurityContextHolder.getContext().setAuthentication(
                new UsernamePasswordAuthenticationToken("me@example.com", null, List.of()));
        when(userRepository.findByEmail("me@example.com")).thenReturn(Optional.of(user));
        var response = userService.getCurrentUserProfile();
        assertEquals(7L, response.getId());
        assertEquals("me@example.com", response.getEmail());
    }

    @Test void deleteOnlyDeletesAuthenticatedUser() {
        User user = new User(); user.setEmail("me@example.com");
        SecurityContextHolder.getContext().setAuthentication(
                new UsernamePasswordAuthenticationToken("me@example.com", null, List.of()));
        when(userRepository.findByEmail("me@example.com")).thenReturn(Optional.of(user));
        userService.deleteCurrentUser();
        verify(userRepository).delete(user);
    }
}
