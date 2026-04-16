package com.vaultflow.fileservice.dto;

import lombok.Data;

@Data
public class ShareRequest {
    private String username;
    private String permission; // VIEW or DOWNLOAD
}

