package com.vaultflow.fileservice.dto;

import lombok.Builder;
import lombok.Data;

import java.time.Instant;
import java.util.UUID;

@Data
@Builder
public class FolderResponse {
    private UUID id;
    private String name;
    private UUID parentId;
    private Instant createdAt;
}

