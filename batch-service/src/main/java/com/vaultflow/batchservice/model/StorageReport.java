package com.vaultflow.batchservice.model;

import jakarta.persistence.*;
import lombok.*;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "storage_reports", schema = "batch_service")
@Getter @Setter
@NoArgsConstructor @AllArgsConstructor
@Builder
public class StorageReport {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(name = "owner_id")
    private UUID ownerId;

    @Column(name = "total_files")
    private int totalFiles;

    @Column(name = "total_bytes")
    private long totalBytes;

    @Column(name = "report_path", length = 500)
    private String reportPath;

    @Column(name = "generated_at")
    @Builder.Default
    private Instant generatedAt = Instant.now();
}

