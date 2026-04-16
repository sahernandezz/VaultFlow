package com.vaultflow.fileservice.model;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;

import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "file_shares", schema = "file_service")
@Getter @Setter
@NoArgsConstructor @AllArgsConstructor
@Builder
public class FileShare {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(name = "file_id", nullable = false)
    private UUID fileId;

    @Column(name = "owner_id", nullable = false)
    private UUID ownerId;

    @Column(name = "shared_with_id", nullable = false)
    private UUID sharedWithId;

    @Column(nullable = false, length = 20)
    @Builder.Default
    private String permission = "VIEW";

    @CreationTimestamp
    @Column(name = "created_at", updatable = false)
    private Instant createdAt;
}

