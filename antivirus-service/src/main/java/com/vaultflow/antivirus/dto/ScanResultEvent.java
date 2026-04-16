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
public class ScanResultEvent implements Serializable {
    private UUID fileId;
    private String storedName;
    private String originalName;
    private UUID ownerId;
    private String status;       // CLEAN or INFECTED
    private String detail;       // virus name if infected
}

