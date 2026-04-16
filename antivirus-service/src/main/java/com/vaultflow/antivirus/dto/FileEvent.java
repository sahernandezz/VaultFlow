package com.vaultflow.antivirus.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.io.Serializable;
import java.util.UUID;

@Data
@Builder
@AllArgsConstructor
@NoArgsConstructor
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

