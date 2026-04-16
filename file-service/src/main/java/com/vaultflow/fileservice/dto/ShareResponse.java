package com.vaultflow.fileservice.dto;

import lombok.Builder;
import lombok.Data;

import java.time.Instant;
import java.util.UUID;

@Data
@Builder
public class ShareResponse {
    private UUID id;
    private UUID fileId;
    private String fileName;
    private String sharedWithUsername;
    private String ownerUsername;
    private String permission;
    private Instant createdAt;
}

