package com.vaultflow.gateway.controller;

import com.vaultflow.gateway.model.User;
import com.vaultflow.gateway.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.UUID;

/**
 * Admin endpoints — restricted to ROOT role only.
 */
@RestController
@RequestMapping("/api/admin")
@RequiredArgsConstructor
@PreAuthorize("hasRole('ROOT')")
public class AdminController {

    private final UserRepository userRepository;

    /**
     * List all users.
     */
    @GetMapping("/users")
    public ResponseEntity<List<Map<String, Object>>> listUsers() {
        List<Map<String, Object>> users = userRepository.findAll().stream()
                .map(u -> Map.<String, Object>of(
                        "id", u.getId().toString(),
                        "username", u.getUsername(),
                        "email", u.getEmail(),
                        "role", u.getRole(),
                        "enabled", u.isEnabled(),
                        "createdAt", u.getCreatedAt() != null ? u.getCreatedAt().toString() : ""
                ))
                .toList();
        return ResponseEntity.ok(users);
    }

    /**
     * Change a user's role (cannot escalate to ROOT).
     */
    @PutMapping("/users/{userId}/role")
    public ResponseEntity<Map<String, String>> changeRole(
            @PathVariable UUID userId,
            @RequestBody Map<String, String> body) {
        String newRole = body.get("role");

        if ("ROOT".equalsIgnoreCase(newRole)) {
            return ResponseEntity.badRequest()
                    .body(Map.of("error", "Cannot assign ROOT role"));
        }

        if (!"USER".equalsIgnoreCase(newRole)) {
            return ResponseEntity.badRequest()
                    .body(Map.of("error", "Rol inválido. Rol válido: USER"));
        }

        User user = userRepository.findById(userId)
                .orElseThrow(() -> new RuntimeException("User not found"));

        if ("ROOT".equals(user.getRole())) {
            return ResponseEntity.badRequest()
                    .body(Map.of("error", "Cannot modify ROOT user's role"));
        }

        user.setRole(newRole.toUpperCase());
        userRepository.save(user);

        return ResponseEntity.ok(Map.of(
                "message", "Role updated",
                "username", user.getUsername(),
                "role", user.getRole()
        ));
    }

    /**
     * Enable or disable a user account.
     */
    @PutMapping("/users/{userId}/enabled")
    public ResponseEntity<Map<String, Object>> setEnabled(
            @PathVariable UUID userId,
            @RequestBody Map<String, Boolean> body) {
        Boolean enabled = body.get("enabled");
        if (enabled == null) {
            return ResponseEntity.badRequest()
                    .body(Map.of("error", "Missing 'enabled' field"));
        }

        User user = userRepository.findById(userId)
                .orElseThrow(() -> new RuntimeException("User not found"));

        if ("ROOT".equals(user.getRole())) {
            return ResponseEntity.badRequest()
                    .body(Map.of("error", "Cannot disable ROOT user"));
        }

        user.setEnabled(enabled);
        userRepository.save(user);

        return ResponseEntity.ok(Map.of(
                "message", enabled ? "User enabled" : "User disabled",
                "username", user.getUsername(),
                "enabled", user.isEnabled()
        ));
    }
}

