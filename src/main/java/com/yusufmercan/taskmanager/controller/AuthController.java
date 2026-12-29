package com.yusufmercan.taskmanager.controller;

import com.yusufmercan.taskmanager.dto.LoginRequest;
import com.yusufmercan.taskmanager.entity.User;
import com.yusufmercan.taskmanager.exception.InvalidCredentialsException;
import com.yusufmercan.taskmanager.repository.UserRepository;
import com.yusufmercan.taskmanager.service.JwtService;
import com.yusufmercan.taskmanager.service.LoginRateLimiter;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Locale;

@RestController
@RequestMapping("/api/auth")
@Tag(name = "Authentication", description = "Endpoints for user authentication")
public class AuthController {

    private static final String INVALID_CREDENTIALS = "Invalid email or password";

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final LoginRateLimiter loginRateLimiter;
    private final String dummyPasswordHash;

    public AuthController(
            UserRepository userRepository,
            PasswordEncoder passwordEncoder,
            JwtService jwtService,
            LoginRateLimiter loginRateLimiter
    ) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
        this.loginRateLimiter = loginRateLimiter;
        // A per-startup random hash allows an expensive BCrypt comparison for unknown accounts.
        this.dummyPasswordHash = passwordEncoder.encode(java.util.UUID.randomUUID().toString());
    }

    @PostMapping("/login")
    @Operation(summary = "Login", description = "Authenticates a user and returns a JWT token")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Login successful"),
            @ApiResponse(responseCode = "400", description = "Invalid login request"),
            @ApiResponse(responseCode = "401", description = "Invalid email or password"),
            @ApiResponse(responseCode = "429", description = "Too many login attempts")
    })
    public String login(
            @Valid @RequestBody LoginRequest request,
            HttpServletRequest httpRequest
    ) {
        String clientKey = httpRequest.getRemoteAddr();
        loginRateLimiter.checkAllowed(clientKey);

        String email = request.getEmail().trim().toLowerCase(Locale.ROOT);
        User user = userRepository.findByEmail(email).orElse(null);

        String passwordHash = user == null ? dummyPasswordHash : user.getPassword();
        boolean passwordMatches = passwordEncoder.matches(request.getPassword(), passwordHash);

        if (user == null || !passwordMatches) {
            loginRateLimiter.recordFailure(clientKey);
            throw new InvalidCredentialsException(INVALID_CREDENTIALS);
        }

        loginRateLimiter.recordSuccess(clientKey);
        return jwtService.generateToken(user.getEmail());
    }
}
