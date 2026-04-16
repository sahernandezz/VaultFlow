package com.vaultflow.fileservice.service;

import com.vaultflow.fileservice.config.KafkaTopicConfig;
import com.vaultflow.fileservice.dto.FileEvent;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.kafka.core.KafkaTemplate;

import java.util.UUID;

import static org.mockito.Mockito.verify;

@ExtendWith(MockitoExtension.class)
class KafkaProducerServiceTest {

    @Mock
    private KafkaTemplate<String, FileEvent> kafkaTemplate;

    @InjectMocks
    private KafkaProducerService kafkaProducerService;

    @Test
    @DisplayName("sendFileUploaded envía evento al topic correcto con fileId como key")
    void sendFileUploaded_sendsToCorrectTopic() {
        UUID fileId = UUID.randomUUID();
        FileEvent event = FileEvent.builder()
                .fileId(fileId)
                .storedName("stored.pdf")
                .bucket("quarantine")
                .originalName("test.pdf")
                .contentType("application/pdf")
                .sizeBytes(1024)
                .ownerId(UUID.randomUUID())
                .checksumSha256("abc123")
                .build();

        kafkaProducerService.sendFileUploaded(event);

        verify(kafkaTemplate).send(
                KafkaTopicConfig.FILE_UPLOADED,
                fileId.toString(),
                event
        );
    }
}

