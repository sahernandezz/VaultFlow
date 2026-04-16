package com.vaultflow.fileservice.service;

import com.vaultflow.fileservice.model.ScanStatus;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.stereotype.Service;

import java.util.Map;
import java.util.UUID;

/**
 * Consumes scan result events from Kafka and updates file metadata accordingly.
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class ScanResultConsumer {

    private final FileStorageService fileStorageService;

    @KafkaListener(
            topics = "file.clean",
            groupId = "file-service-group",
            properties = {
                    "spring.json.value.default.type=java.util.LinkedHashMap",
                    "spring.json.use.type.headers=false"
            }
    )
    public void onFileClean(Map<String, Object> event) {
        UUID fileId = UUID.fromString((String) event.get("fileId"));
        log.info("File CLEAN → fileId={}", fileId);
        fileStorageService.updateScanStatus(fileId, ScanStatus.CLEAN, "files", null);
    }

    @KafkaListener(
            topics = "file.infected",
            groupId = "file-service-group",
            properties = {
                    "spring.json.value.default.type=java.util.LinkedHashMap",
                    "spring.json.use.type.headers=false"
            }
    )
    public void onFileInfected(Map<String, Object> event) {
        UUID fileId = UUID.fromString((String) event.get("fileId"));
        String detail = (String) event.get("detail");
        log.warn("File INFECTED → fileId={}, threat={}", fileId, detail);
        fileStorageService.updateScanStatus(fileId, ScanStatus.INFECTED, null, detail);
    }
}
