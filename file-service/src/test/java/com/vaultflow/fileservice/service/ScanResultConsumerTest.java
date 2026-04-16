package com.vaultflow.fileservice.service;

import com.vaultflow.fileservice.model.ScanStatus;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.Map;
import java.util.UUID;

import static org.mockito.Mockito.verify;

@ExtendWith(MockitoExtension.class)
class ScanResultConsumerTest {

    @Mock
    private FileStorageService fileStorageService;

    @InjectMocks
    private ScanResultConsumer scanResultConsumer;

    @Test
    @DisplayName("onFileClean actualiza estado a CLEAN y mueve al bucket 'files'")
    void onFileClean_updatesStatusToClean() {
        UUID fileId = UUID.randomUUID();
        Map<String, Object> event = Map.of("fileId", fileId.toString());

        scanResultConsumer.onFileClean(event);

        verify(fileStorageService).updateScanStatus(fileId, ScanStatus.CLEAN, "files", null);
    }

    @Test
    @DisplayName("onFileInfected actualiza estado a INFECTED sin mover archivo")
    void onFileInfected_updatesStatusToInfected() {
        UUID fileId = UUID.randomUUID();
        Map<String, Object> event = Map.of(
                "fileId", fileId.toString(),
                "detail", "Eicar-Signature"
        );

        scanResultConsumer.onFileInfected(event);

        verify(fileStorageService).updateScanStatus(fileId, ScanStatus.INFECTED, null, "Eicar-Signature");
    }

    @Test
    @DisplayName("onFileInfected sin campo detail no falla")
    void onFileInfected_noDetail() {
        UUID fileId = UUID.randomUUID();
        Map<String, Object> event = Map.of("fileId", fileId.toString());

        // detail será null — el método solo lee pero no usa en la llamada
        scanResultConsumer.onFileInfected(event);

        verify(fileStorageService).updateScanStatus(fileId, ScanStatus.INFECTED, null, null);
    }
}

