package com.vaultflow.batchservice.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.UUID;

@Data
@Builder
@AllArgsConstructor
@NoArgsConstructor
public class StorageReportDTO {
    private UUID ownerId;
    private String username;
    private int totalFiles;
    private long totalBytes;
    private int cleanFiles;
    private int infectedFiles;
    private int pendingFiles;
}

