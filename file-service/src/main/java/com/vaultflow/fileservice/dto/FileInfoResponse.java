package com.vaultflow.fileservice.dto;

import com.vaultflow.fileservice.model.ScanStatus;
import lombok.Builder;
import lombok.Data;

import java.time.Instant;
import java.util.UUID;

@Data
@Builder
public class FileInfoResponse {
    private UUID id;
    private String originalName;
    private String contentType;
    private long sizeBytes;
    private ScanStatus scanStatus;
    private String bucket;
    private UUID folderId;
    private boolean deleted;
    private Instant deletedAt;
    private Instant createdAt;
    private String ownerUsername;
    private String threatDetail;
    private UUID ownerId;
}

