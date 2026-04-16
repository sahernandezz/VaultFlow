package com.vaultflow.fileservice.model;

import jakarta.persistence.*;
import lombok.Getter;

import java.util.UUID;

/**
 * Read-only entity to resolve user IDs to usernames via cross-schema query.
 */
@Entity
@Table(name = "users", schema = "gateway")
@Getter
public class GatewayUser {

    @Id
    private UUID id;

    @Column(nullable = false)
    private String username;

    @Column(nullable = false)
    private String email;
}

