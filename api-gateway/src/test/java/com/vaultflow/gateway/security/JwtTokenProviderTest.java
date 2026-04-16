package com.vaultflow.gateway.security;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.util.UUID;

import static org.assertj.core.api.Assertions.*;

class JwtTokenProviderTest {

    private JwtTokenProvider provider;
    private static final String SECRET = "TestSecretKeyForJWTTokenGenerationInUnitTests2026!MustBe256BitsLong!!";
    private static final long EXPIRATION_MS = 86400000;

    @BeforeEach
    void setUp() {
        provider = new JwtTokenProvider(SECRET, EXPIRATION_MS);
    }

    @Test
    @DisplayName("generateToken crea un token válido con claims correctos")
    void generateToken_validClaims() {
        UUID userId = UUID.randomUUID();
        String username = "admin";
        String role = "ADMIN";

        String token = provider.generateToken(userId, username, role);

        assertThat(token).isNotBlank();
        assertThat(provider.validateToken(token)).isTrue();
        assertThat(provider.getUserId(token)).isEqualTo(userId);
        assertThat(provider.getUsername(token)).isEqualTo(username);
        assertThat(provider.getRole(token)).isEqualTo(role);
    }

    @Test
    @DisplayName("validateToken devuelve false para token inválido")
    void validateToken_invalidToken() {
        assertThat(provider.validateToken("invalid.token.here")).isFalse();
    }

    @Test
    @DisplayName("validateToken devuelve false para token nulo o vacío")
    void validateToken_nullOrEmpty() {
        assertThat(provider.validateToken(null)).isFalse();
        assertThat(provider.validateToken("")).isFalse();
    }

    @Test
    @DisplayName("validateToken devuelve false para token expirado")
    void validateToken_expiredToken() {
        // Crear un provider con expiración de 0ms (token expira inmediatamente)
        JwtTokenProvider expiredProvider = new JwtTokenProvider(SECRET, 0);
        String token = expiredProvider.generateToken(UUID.randomUUID(), "user", "USER");

        assertThat(expiredProvider.validateToken(token)).isFalse();
    }

    @Test
    @DisplayName("validateToken devuelve false con clave secreta diferente")
    void validateToken_wrongSecret() {
        String token = provider.generateToken(UUID.randomUUID(), "user", "USER");

        JwtTokenProvider otherProvider = new JwtTokenProvider(
                "OtherSecretKeyForJWTTokenGenerationInTests2026!MustBe256BitsLong!!", EXPIRATION_MS);

        assertThat(otherProvider.validateToken(token)).isFalse();
    }

    @Test
    @DisplayName("getExpirationMs devuelve el valor configurado")
    void getExpirationMs_returnsConfigured() {
        assertThat(provider.getExpirationMs()).isEqualTo(EXPIRATION_MS);
    }

    @Test
    @DisplayName("getUserId, getUsername, getRole extraen claims correctamente")
    void parseToken_extractsClaims() {
        UUID userId = UUID.randomUUID();
        String token = provider.generateToken(userId, "sergio", "USER");

        assertThat(provider.getUserId(token)).isEqualTo(userId);
        assertThat(provider.getUsername(token)).isEqualTo("sergio");
        assertThat(provider.getRole(token)).isEqualTo("USER");
    }
}

