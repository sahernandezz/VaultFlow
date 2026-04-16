package com.vaultflow.notification.service;

import com.vaultflow.notification.dto.NotificationEvent;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

import java.io.IOException;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.CopyOnWriteArrayList;

/**
 * Manages SSE connections per user and broadcasts events.
 */
@Slf4j
@Service
public class SSEService {

    // userId → list of active SSE emitters (user can have multiple tabs)
    private final Map<UUID, List<SseEmitter>> emitters = new ConcurrentHashMap<>();

    private static final long SSE_TIMEOUT = 30 * 60 * 1000L; // 30 minutes

    public SseEmitter createEmitter(UUID userId) {
        SseEmitter emitter = new SseEmitter(SSE_TIMEOUT);

        emitters.computeIfAbsent(userId, k -> new CopyOnWriteArrayList<>()).add(emitter);

        emitter.onCompletion(() -> removeEmitter(userId, emitter));
        emitter.onTimeout(() -> removeEmitter(userId, emitter));
        emitter.onError(e -> removeEmitter(userId, emitter));

        // Send initial connection event
        try {
            emitter.send(SseEmitter.event()
                    .name("connected")
                    .data(Map.of("message", "SSE connected", "userId", userId.toString())));
        } catch (IOException e) {
            log.error("Failed to send initial SSE event", e);
        }

        log.info("SSE emitter created for userId={}, total={}", userId,
                emitters.getOrDefault(userId, List.of()).size());

        return emitter;
    }

    public void sendToUser(UUID userId, NotificationEvent event) {
        List<SseEmitter> userEmitters = emitters.get(userId);
        if (userEmitters == null || userEmitters.isEmpty()) {
            log.debug("No active SSE emitters for userId={}", userId);
            return;
        }

        List<SseEmitter> deadEmitters = new java.util.ArrayList<>();

        for (SseEmitter emitter : userEmitters) {
            try {
                emitter.send(SseEmitter.event()
                        .name(event.getType())
                        .data(event));
            } catch (IOException e) {
                deadEmitters.add(emitter);
            }
        }

        userEmitters.removeAll(deadEmitters);
        log.debug("Sent SSE event type={} to userId={}, delivered={}, dead={}",
                event.getType(), userId, userEmitters.size(), deadEmitters.size());
    }

    public void broadcast(NotificationEvent event) {
        emitters.forEach((userId, userEmitters) -> sendToUser(userId, event));
    }

    private void removeEmitter(UUID userId, SseEmitter emitter) {
        List<SseEmitter> userEmitters = emitters.get(userId);
        if (userEmitters != null) {
            userEmitters.remove(emitter);
            if (userEmitters.isEmpty()) {
                emitters.remove(userId);
            }
        }
    }

    public int getActiveConnectionCount() {
        return emitters.values().stream().mapToInt(List::size).sum();
    }
}

