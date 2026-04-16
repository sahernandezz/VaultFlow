package com.vaultflow.notification.controller;

import com.vaultflow.notification.service.SSEService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/notifications")
@RequiredArgsConstructor
public class SSEController {

    private final SSEService sseService;

    /**
     * SSE endpoint — clients connect here to receive real-time events.
     * The X-User-Id header is set by the API Gateway after JWT validation.
     */
    @GetMapping(value = "/stream", produces = MediaType.TEXT_EVENT_STREAM_VALUE)
    public SseEmitter stream(@RequestHeader("X-User-Id") UUID userId) {
        return sseService.createEmitter(userId);
    }

    @GetMapping("/status")
    public Map<String, Object> status() {
        return Map.of(
                "activeConnections", sseService.getActiveConnectionCount(),
                "status", "UP"
        );
    }
}

