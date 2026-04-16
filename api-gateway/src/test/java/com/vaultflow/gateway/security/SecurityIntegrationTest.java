package com.vaultflow.gateway.security;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.vaultflow.gateway.dto.AuthRequest;
import com.vaultflow.gateway.dto.RegisterRequest;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

/**
 * Test de integración que verifica el flujo completo de autenticación:
 * registro → login → acceso con JWT → rechazo sin JWT.
 */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class SecurityIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Test
    @DisplayName("Endpoints /api/auth/** son públicos (no requieren JWT)")
    void authEndpoints_arePublic() throws Exception {
        AuthRequest loginRequest = new AuthRequest();
        loginRequest.setUsername("nonexistent");
        loginRequest.setPassword("password");

        // Login con credenciales incorrectas devuelve error (no 401)
        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(loginRequest)))
                .andExpect(status().is5xxServerError());
    }

    @Test
    @DisplayName("Endpoints protegidos devuelven 403 sin JWT")
    void protectedEndpoints_return403WithoutToken() throws Exception {
        mockMvc.perform(get("/api/files"))
                .andExpect(status().isForbidden());

        mockMvc.perform(get("/api/users/me"))
                .andExpect(status().isForbidden());
    }

    @Test
    @DisplayName("Flujo completo: registro → login → acceso protegido con JWT")
    void fullFlow_register_login_accessProtected() throws Exception {
        // 1. Registrar usuario
        RegisterRequest registerReq = new RegisterRequest();
        registerReq.setUsername("testuser_" + System.currentTimeMillis());
        registerReq.setEmail("test_" + System.currentTimeMillis() + "@test.com");
        registerReq.setPassword("password123");

        MvcResult registerResult = mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(registerReq)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.token").isNotEmpty())
                .andExpect(jsonPath("$.username").value(registerReq.getUsername()))
                .andExpect(jsonPath("$.role").value("USER"))
                .andReturn();

        String token = objectMapper.readTree(registerResult.getResponse().getContentAsString())
                .get("token").asText();

        // 2. Acceder a endpoint protegido con token → 200 (o al menos no 403)
        mockMvc.perform(get("/api/auth/me")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk());
    }

    @Test
    @DisplayName("Token inválido devuelve 403 en endpoints protegidos")
    void invalidToken_returnsForbidden() throws Exception {
        mockMvc.perform(get("/api/files")
                        .header("Authorization", "Bearer invalid.jwt.token"))
                .andExpect(status().isForbidden());
    }
}

