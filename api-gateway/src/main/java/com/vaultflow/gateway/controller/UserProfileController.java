package com.vaultflow.gateway.controller;

import com.vaultflow.gateway.model.User;
import com.vaultflow.gateway.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;

import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/users")
@RequiredArgsConstructor
public class UserProfileController {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    /**
     * Get the authenticated user's own profile.
     */
    @GetMapping("/me")
    public ResponseEntity<?> getMyProfile(Authentication auth) {
        UUID userId = (UUID) auth.getPrincipal();
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new RuntimeException("User not found"));
        return ResponseEntity.ok(toProfileMap(user));
    }

    /**
     * Update the authenticated user's email.
     */
    @PutMapping("/me")
    public ResponseEntity<?> updateProfile(Authentication auth,
                                            @RequestBody Map<String, String> body) {
        UUID userId = (UUID) auth.getPrincipal();
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new RuntimeException("User not found"));

        String newEmail = body.get("email");
        if (newEmail != null && !newEmail.isBlank()) {
            // Check uniqueness
            var existing = userRepository.findByEmail(newEmail);
            if (existing.isPresent() && !existing.get().getId().equals(userId)) {
                return ResponseEntity.badRequest().body(Map.of("error", "Email already in use"));
            }
            user.setEmail(newEmail);
        }

        userRepository.save(user);
        return ResponseEntity.ok(toProfileMap(user));
    }

    /**
     * Change the authenticated user's password.
     */
    @PutMapping("/me/password")
    public ResponseEntity<?> changePassword(Authentication auth,
                                             @RequestBody Map<String, String> body) {
        UUID userId = (UUID) auth.getPrincipal();
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new RuntimeException("User not found"));

        String currentPassword = body.get("currentPassword");
        String newPassword = body.get("newPassword");

        if (currentPassword == null || newPassword == null) {
            return ResponseEntity.badRequest().body(Map.of("error", "Both currentPassword and newPassword are required"));
        }

        if (!passwordEncoder.matches(currentPassword, user.getPasswordHash())) {
            return ResponseEntity.badRequest().body(Map.of("error", "Current password is incorrect"));
        }

        if (newPassword.length() < 6) {
            return ResponseEntity.badRequest().body(Map.of("error", "Password must be at least 6 characters"));
        }

        user.setPasswordHash(passwordEncoder.encode(newPassword));
        userRepository.save(user);
        return ResponseEntity.ok(Map.of("message", "Password changed successfully"));
    }

    /**
     * Get a public user profile by username.
     */
    @GetMapping("/{username}")
    public ResponseEntity<?> getPublicProfile(@PathVariable String username) {
        // Avoid conflict with /me, /search etc.
        if ("me".equals(username) || "search".equals(username)) {
            return ResponseEntity.notFound().build();
        }
        User user = userRepository.findByUsername(username)
                .orElseThrow(() -> new RuntimeException("User not found"));
        return ResponseEntity.ok(toProfileMap(user));
    }

    /**
     * Get users by IDs (batch lookup for file-service resolution).
     */
    @PostMapping("/by-ids")
    public ResponseEntity<?> getUsersByIds(@RequestBody Map<String, java.util.List<String>> body) {
        var ids = body.getOrDefault("ids", java.util.List.of());
        var users = ids.stream()
                .map(id -> {
                    try {
                        return userRepository.findById(UUID.fromString(id)).orElse(null);
                    } catch (Exception e) {
                        return null;
                    }
                })
                .filter(u -> u != null)
                .map(u -> Map.of(
                        "id", u.getId().toString(),
                        "username", u.getUsername(),
                        "email", u.getEmail()
                ))
                .toList();
        return ResponseEntity.ok(users);
    }

    private Map<String, Object> toProfileMap(User user) {
        return Map.of(
                "id", user.getId().toString(),
                "username", user.getUsername(),
                "email", user.getEmail(),
                "role", user.getRole(),
                "createdAt", user.getCreatedAt() != null ? user.getCreatedAt().toString() : ""
        );
    }
}

