package com.vaultflow.fileservice.service;

import com.vaultflow.fileservice.config.KafkaTopicConfig;
import com.vaultflow.fileservice.dto.FileEvent;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.stereotype.Service;

@Slf4j
@Service
@RequiredArgsConstructor
public class KafkaProducerService {

    private final KafkaTemplate<String, FileEvent> kafkaTemplate;

    public void sendFileUploaded(FileEvent event) {
        log.info("Publishing file.uploaded → fileId={}", event.getFileId());
        kafkaTemplate.send(KafkaTopicConfig.FILE_UPLOADED, event.getFileId().toString(), event);
    }
}

