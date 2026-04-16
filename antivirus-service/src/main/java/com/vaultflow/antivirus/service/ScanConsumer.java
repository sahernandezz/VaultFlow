package com.vaultflow.antivirus.service;

import com.vaultflow.antivirus.dto.FileEvent;
import com.vaultflow.antivirus.dto.ScanResultEvent;
import io.minio.GetObjectArgs;
import io.minio.MinioClient;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.stereotype.Service;

import java.io.InputStream;

@Slf4j
@Service
@RequiredArgsConstructor
public class ScanConsumer {

    private final ClamAVService clamAVService;
    private final MinioClient minioClient;
    private final KafkaTemplate<String, ScanResultEvent> kafkaTemplate;

    @KafkaListener(
            topics = "file.uploaded",
            groupId = "antivirus-group",
            properties = {
                    "spring.json.value.default.type=com.vaultflow.antivirus.dto.FileEvent"
            }
    )
    public void onFileUploaded(FileEvent event) {
        log.info("Received file.uploaded → fileId={}, name={}", event.getFileId(), event.getOriginalName());

        try {
            // Download file from MinIO quarantine
            InputStream fileStream = minioClient.getObject(GetObjectArgs.builder()
                    .bucket(event.getBucket())
                    .object(event.getStoredName())
                    .build());

            // Scan with ClamAV
            ClamAVService.ScanResult result = clamAVService.scan(fileStream);

            // Build result event
            ScanResultEvent scanResult = ScanResultEvent.builder()
                    .fileId(event.getFileId())
                    .storedName(event.getStoredName())
                    .originalName(event.getOriginalName())
                    .ownerId(event.getOwnerId())
                    .status(result.clean() ? "CLEAN" : "INFECTED")
                    .detail(result.detail())
                    .build();

            // Publish to appropriate topic
            String topic = result.clean() ? "file.clean" : "file.infected";
            kafkaTemplate.send(topic, event.getFileId().toString(), scanResult);

            log.info("Scan complete → fileId={}, status={}, detail={}",
                    event.getFileId(), scanResult.getStatus(), scanResult.getDetail());

        } catch (Exception e) {
            log.error("Scan failed for fileId={}", event.getFileId(), e);
        }
    }
}

