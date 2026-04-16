package com.vaultflow.gateway.config;

import org.springframework.boot.context.properties.ConfigurationProperties;
import lombok.Data;

@Data
@ConfigurationProperties(prefix = "gateway.routes")
public class GatewayRoutesConfig {
    private String fileService;
    private String batchService;
    private String antivirusService;
    private String notificationService;
}

