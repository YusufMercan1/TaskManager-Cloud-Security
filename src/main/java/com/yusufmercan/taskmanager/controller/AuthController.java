package com.yusufmercan.taskmanager.controller;

import com.yusufmercan.taskmanager.dto.LoginRequest;
import com.yusufmercan.taskmanager.entity.User;
import com.yusufmercan.taskmanager.exception.InvalidCredentialsException;
import com.yusufmercan.taskmanager.repository.UserRepository;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.tags.Tag;
import com.yusufmercan.taskmanager.service.JwtService;
import com.yusufmercan.taskmanager.service.LoginRateLimiter;
import jakarta.validation.Valid;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;
import jakarta.servlet.http.HttpServletRequest;
import java.util.Locale;

@RestController
@RequestMapping("/api/auth")
@Tag(
        name = "Authentication",
        description = "Endpoints for user authentication"
)
public class AuthController {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final LoginRateLimiter loginRateLimiter;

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
    }

    @PostMapping("/login")
    @Operation(
            summary = "Login",
            description = "Authenticates a user and returns a JWT token"
    )
    @ApiResponses({
            @ApiResponse(
                    responseCode = "200",
                    description = "Login successful"
            ),
            @ApiResponse(
                    responseCode = "400",
                    description = "Invalid login request"
            ),
            @ApiResponse(
                    responseCode = "401",
                    description = "Invalid email or password"
            )
    })
    public String login(
            @Valid @RequestBody LoginRequest request,
            HttpServletRequest httpRequest
    ) {
        String clientKey = httpRequest.getRemoteAddr();
        loginRateLimiter.checkAllowed(clientKey);

        User user = userRepository.findByEmail(request.getEmail().trim().toLowerCase(Locale.ROOT))
                .orElseThrow(() -> {
                    loginRateLimiter.recordFailure(clientKey);
                    return new InvalidCredentialsException("Invalid email or password");
                });

        if (!passwordEncoder.matches(
                request.getPassword(),
                user.getPassword()
        )) {
            loginRateLimiter.recordFailure(clientKey);
            throw new InvalidCredentialsException("Invalid email or password");
        }

        loginRateLimiter.recordSuccess(clientKey);
        return jwtService.generateToken(user.getEmail());
    }
}