package com.vaultflow.gateway.controller;

import com.vaultflow.gateway.config.GatewayRoutesConfig;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.*;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.client.RestClient;

import java.io.IOException;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URI;
import java.util.UUID;

/**
 * Reverse-proxy controller that forwards authenticated requests
 * to the appropriate downstream microservice.
 */
@Slf4j
@RestController
@RequiredArgsConstructor
public class ProxyController {

    private final RestClient restClient;
    private final GatewayRoutesConfig routes;

    // ── File Service ──

    @RequestMapping(value = "/api/files/**", method = {
            RequestMethod.GET, RequestMethod.POST,
            RequestMethod.PUT, RequestMethod.DELETE
    })
    public ResponseEntity<byte[]> proxyFiles(HttpServletRequest request,
                                              Authentication auth) {
        return forward(routes.getFileService(), request, auth);
    }

    // ── Batch Service (ROOT-only, enforced by SecurityConfig) ──

    @RequestMapping(value = "/api/batch/**", method = {
            RequestMethod.GET, RequestMethod.POST,
            RequestMethod.PUT, RequestMethod.DELETE
    })
    public ResponseEntity<byte[]> proxyBatch(HttpServletRequest request,
                                              Authentication auth) {
        return forward(routes.getBatchService(), request, auth);
    }

    // ── Notification Service (non-SSE endpoints) ──

    @PostMapping("/api/notifications/**")
    public ResponseEntity<byte[]> proxyNotificationsPost(HttpServletRequest request,
                                                          Authentication auth) {
        return forward(routes.getNotificationService(), request, auth);
    }

    // ── Notification Service SSE (streaming proxy) ──

    @GetMapping(value = "/api/notifications/stream", produces = MediaType.TEXT_EVENT_STREAM_VALUE)
    public void proxySSE(HttpServletRequest request,
                         HttpServletResponse response,
                         Authentication auth) {
        UUID userId = (UUID) auth.getPrincipal();
        String username = (String) auth.getCredentials();
        String targetUrl = routes.getNotificationService()
                + "/api/notifications/stream";

        log.debug("SSE proxy → {} for user {}", targetUrl, userId);

        HttpURLConnection conn = null;
        try {
            conn = (HttpURLConnection) URI.create(targetUrl).toURL().openConnection();
            conn.setRequestMethod("GET");
            conn.setRequestProperty("Accept", "text/event-stream");
            conn.setRequestProperty("X-User-Id", userId.toString());
            conn.setRequestProperty("X-Username", username);
            conn.setRequestProperty("X-User-Role",
                    auth.getAuthorities().iterator().next().getAuthority());
            conn.setDoInput(true);
            conn.setReadTimeout(0); // infinite

            response.setContentType("text/event-stream");
            response.setCharacterEncoding("UTF-8");
            response.setHeader("Cache-Control", "no-cache");
            response.setHeader("Connection", "keep-alive");
            response.setHeader("X-Accel-Buffering", "no");
            response.flushBuffer();

            try (InputStream in = conn.getInputStream()) {
                byte[] buffer = new byte[1024];
                int bytesRead;
                while ((bytesRead = in.read(buffer)) != -1) {
                    response.getOutputStream().write(buffer, 0, bytesRead);
                    response.getOutputStream().flush();
                }
            }
        } catch (IOException e) {
            log.debug("SSE connection closed: {}", e.getMessage());
        } finally {
            if (conn != null) conn.disconnect();
        }
    }

    // ── Notification Service (other GET endpoints) ──

    @GetMapping("/api/notifications/status")
    public ResponseEntity<byte[]> proxyNotificationsStatus(HttpServletRequest request,
                                                            Authentication auth) {
        return forward(routes.getNotificationService(), request, auth);
    }

    // ── Forward logic ──

    private ResponseEntity<byte[]> forward(String baseUrl,
                                            HttpServletRequest request,
                                            Authentication auth) {
        String path = request.getRequestURI();
        String query = request.getQueryString();
        String targetUrl = baseUrl + path + (query != null ? "?" + query : "");

        log.debug("Forwarding {} {} → {}", request.getMethod(), path, targetUrl);

        UUID userId = (UUID) auth.getPrincipal();
        String username = (String) auth.getCredentials();

        // Read raw body from the request input stream (preserves multipart/form-data)
        byte[] body;
        try {
            body = request.getInputStream().readAllBytes();
        } catch (IOException e) {
            log.error("Failed to read request body", e);
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).build();
        }

        var spec = restClient.method(HttpMethod.valueOf(request.getMethod()))
                .uri(targetUrl)
                .header("X-User-Id", userId.toString())
                .header("X-Username", username)
                .header("X-User-Role", auth.getAuthorities().iterator().next().getAuthority());

        // Forward Content-Type if present (critical for multipart boundary)
        String contentType = request.getContentType();
        if (contentType != null) {
            spec = spec.header(HttpHeaders.CONTENT_TYPE, contentType);
        }

        if (body != null && body.length > 0) {
            spec = spec.body(body);
        }

        return spec.exchange((req, res) -> {
            byte[] responseBody = res.getBody().readAllBytes();
            HttpHeaders headers = new HttpHeaders();
            res.getHeaders().forEach((name, values) -> {
                if (!name.equalsIgnoreCase("Transfer-Encoding")) {
                    headers.addAll(name, values);
                }
            });
            return new ResponseEntity<>(responseBody, headers, res.getStatusCode());
        });
    }
}

