package com.vaultflow.notification.service;

import com.vaultflow.notification.dto.NotificationEvent;
import com.vaultflow.notification.dto.ScanResultEvent;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.stereotype.Service;

import java.time.Instant;

@Slf4j
@Service
@RequiredArgsConstructor
public class NotificationConsumer {

    private final SSEService sseService;

    @KafkaListener(
            topics = "file.clean",
            groupId = "notification-group",
            properties = {
                    "spring.json.value.default.type=com.vaultflow.notification.dto.ScanResultEvent"
            }
    )
    public void onFileClean(ScanResultEvent event) {
        log.info("File clean → fileId={}, name={}", event.getFileId(), event.getOriginalName());

        NotificationEvent notification = NotificationEvent.builder()
                .type("FILE_CLEAN")
                .fileId(event.getFileId())
                .fileName(event.getOriginalName())
                .ownerId(event.getOwnerId())
                .detail("File passed antivirus scan")
                .timestamp(Instant.now().toString())
                .build();

        sseService.sendToUser(event.getOwnerId(), notification);
    }

    @KafkaListener(
            topics = "file.infected",
            groupId = "notification-group",
            properties = {
                    "spring.json.value.default.type=com.vaultflow.notification.dto.ScanResultEvent"
            }
    )
    public void onFileInfected(ScanResultEvent event) {
        log.info("File INFECTED → fileId={}, name={}, virus={}",
                event.getFileId(), event.getOriginalName(), event.getDetail());

        NotificationEvent notification = NotificationEvent.builder()
                .type("FILE_INFECTED")
                .fileId(event.getFileId())
                .fileName(event.getOriginalName())
                .ownerId(event.getOwnerId())
                .detail("Threat detected: " + event.getDetail())
                .timestamp(Instant.now().toString())
                .build();

        sseService.sendToUser(event.getOwnerId(), notification);
    }
}

