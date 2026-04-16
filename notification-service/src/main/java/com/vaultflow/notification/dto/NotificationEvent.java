package com.vaultflow.notification.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.Instant;
import java.util.UUID;

@Data
@Builder
@AllArgsConstructor
@NoArgsConstructor
public class NotificationEvent {
    private String type;       // FILE_CLEAN, FILE_INFECTED, JOB_PROGRESS, JOB_COMPLETE
    private UUID fileId;
    private String fileName;
    private UUID ownerId;
    private String detail;
    private String timestamp;
}

