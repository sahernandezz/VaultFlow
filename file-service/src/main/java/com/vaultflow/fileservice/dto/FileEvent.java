package com.vaultflow.fileservice.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;

import java.io.Serializable;
import java.util.UUID;

/**
 * Kafka event payload sent when a file is uploaded.
 */
@Data
@Builder
@AllArgsConstructor
public class FileEvent implements Serializable {
    private UUID fileId;
    private String storedName;
    private String bucket;
    private String originalName;
    private String contentType;
    private long sizeBytes;
    private UUID ownerId;
    private String checksumSha256;
}

