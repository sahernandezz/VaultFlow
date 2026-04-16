package com.vaultflow.fileservice.dto;

import lombok.Data;

@Data
public class CreateFolderRequest {
    private String name;
    private String parentId;
}

