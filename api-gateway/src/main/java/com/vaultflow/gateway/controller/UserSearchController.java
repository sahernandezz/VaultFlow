package com.vaultflow.gateway.controller;

import com.vaultflow.gateway.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/users")
@RequiredArgsConstructor
public class UserSearchController {

    private final UserRepository userRepository;

    @GetMapping("/search")
    public ResponseEntity<List<Map<String, String>>> searchUsers(
            @RequestParam("q") String query) {
        var users = userRepository.findAll().stream()
                .filter(u -> u.getUsername().toLowerCase().contains(query.toLowerCase())
                           || u.getEmail().toLowerCase().contains(query.toLowerCase()))
                .limit(10)
                .map(u -> Map.of(
                        "id", u.getId().toString(),
                        "username", u.getUsername(),
                        "email", u.getEmail()
                ))
                .collect(Collectors.toList());
        return ResponseEntity.ok(users);
    }
}

