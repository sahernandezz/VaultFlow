package com.vaultflow.fileservice.service;

import com.vaultflow.fileservice.dto.FileInfoResponse;
import com.vaultflow.fileservice.model.FileMetadata;
import com.vaultflow.fileservice.model.ScanStatus;
import com.vaultflow.fileservice.repository.FileMetadataRepository;
import io.minio.*;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.util.ReflectionTestUtils;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class FileStorageServiceTest {

    @Mock
    private MinioClient minioClient;

    @Mock
    private FileMetadataRepository fileRepository;

    @Mock
    private KafkaProducerService kafkaProducer;

    @InjectMocks
    private FileStorageService fileStorageService;

    private final UUID ownerId = UUID.randomUUID();

    @Test
    @DisplayName("Upload guarda metadata, sube a MinIO y publica evento Kafka")
    void upload_success() throws Exception {
        ReflectionTestUtils.setField(fileStorageService, "quarantineBucket", "quarantine");
        ReflectionTestUtils.setField(fileStorageService, "filesBucket", "files");

        MockMultipartFile file = new MockMultipartFile(
                "file", "test.pdf", "application/pdf", "PDF content".getBytes());

        when(fileRepository.save(any(FileMetadata.class))).thenAnswer(inv -> {
            FileMetadata m = inv.getArgument(0);
            m.setId(UUID.randomUUID());
            return m;
        });

        FileInfoResponse response = fileStorageService.upload(file, ownerId, null);

        assertThat(response).isNotNull();
        assertThat(response.getOriginalName()).isEqualTo("test.pdf");
        assertThat(response.getContentType()).isEqualTo("application/pdf");
        assertThat(response.getScanStatus()).isEqualTo(ScanStatus.PENDING);

        verify(minioClient).putObject(any(PutObjectArgs.class));
        verify(fileRepository).save(any(FileMetadata.class));
        verify(kafkaProducer).sendFileUploaded(any());
    }

    @Test
    @DisplayName("Download devuelve stream para el propietario correcto")
    void download_ownerAccess() throws Exception {
        UUID fileId = UUID.randomUUID();
        FileMetadata metadata = FileMetadata.builder()
                .id(fileId)
                .originalName("doc.pdf")
                .storedName("stored.pdf")
                .bucket("files")
                .ownerId(ownerId)
                .build();

        when(fileRepository.findById(fileId)).thenReturn(Optional.of(metadata));
        when(minioClient.getObject(any(GetObjectArgs.class))).thenReturn(null);

        fileStorageService.download(fileId, ownerId);

        verify(minioClient).getObject(any(GetObjectArgs.class));
    }

    @Test
    @DisplayName("Download lanza excepción si no es propietario")
    void download_accessDenied() {
        UUID fileId = UUID.randomUUID();
        FileMetadata metadata = FileMetadata.builder()
                .id(fileId)
                .ownerId(UUID.randomUUID()) // diferente al ownerId
                .build();

        when(fileRepository.findById(fileId)).thenReturn(Optional.of(metadata));

        assertThatThrownBy(() -> fileStorageService.download(fileId, ownerId))
                .isInstanceOf(RuntimeException.class)
                .hasMessage("Access denied");
    }

    @Test
    @DisplayName("Download lanza excepción si archivo no existe")
    void download_notFound() {
        UUID fileId = UUID.randomUUID();
        when(fileRepository.findById(fileId)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> fileStorageService.download(fileId, ownerId))
                .isInstanceOf(RuntimeException.class)
                .hasMessage("File not found");
    }

    @Test
    @DisplayName("SoftDelete marca archivo como eliminado")
    void softDelete_success() {
        UUID fileId = UUID.randomUUID();
        FileMetadata metadata = FileMetadata.builder()
                .id(fileId)
                .originalName("doc.pdf")
                .ownerId(ownerId)
                .deleted(false)
                .build();

        when(fileRepository.findById(fileId)).thenReturn(Optional.of(metadata));
        when(fileRepository.save(any())).thenReturn(metadata);

        fileStorageService.softDelete(fileId, ownerId);

        assertThat(metadata.isDeleted()).isTrue();
        assertThat(metadata.getDeletedAt()).isNotNull();
        verify(fileRepository).save(metadata);
    }

    @Test
    @DisplayName("Restore marca archivo como no eliminado")
    void restore_success() {
        UUID fileId = UUID.randomUUID();
        FileMetadata metadata = FileMetadata.builder()
                .id(fileId)
                .originalName("doc.pdf")
                .ownerId(ownerId)
                .deleted(true)
                .build();

        when(fileRepository.findById(fileId)).thenReturn(Optional.of(metadata));
        when(fileRepository.save(any())).thenReturn(metadata);

        fileStorageService.restore(fileId, ownerId);

        assertThat(metadata.isDeleted()).isFalse();
        assertThat(metadata.getDeletedAt()).isNull();
        verify(fileRepository).save(metadata);
    }

    @Test
    @DisplayName("ListFiles retorna archivos del propietario en la carpeta")
    void listFiles_withFolder() {
        UUID folderId = UUID.randomUUID();
        FileMetadata m = FileMetadata.builder()
                .id(UUID.randomUUID())
                .originalName("test.pdf")
                .contentType("application/pdf")
                .sizeBytes(1024)
                .scanStatus(ScanStatus.CLEAN)
                .bucket("files")
                .ownerId(ownerId)
                .folderId(folderId)
                .build();

        when(fileRepository.findByOwnerIdAndDeletedFalseAndFolderIdOrderByCreatedAtDesc(ownerId, folderId))
                .thenReturn(List.of(m));

        List<FileInfoResponse> result = fileStorageService.listFiles(ownerId, folderId);

        assertThat(result).hasSize(1);
        assertThat(result.get(0).getOriginalName()).isEqualTo("test.pdf");
    }

    @Test
    @DisplayName("ListFiles sin folder retorna archivos de raíz")
    void listFiles_rootFolder() {
        when(fileRepository.findByOwnerIdAndDeletedFalseAndFolderIdIsNullOrderByCreatedAtDesc(ownerId))
                .thenReturn(List.of());

        List<FileInfoResponse> result = fileStorageService.listFiles(ownerId, null);

        assertThat(result).isEmpty();
    }

    @Test
    @DisplayName("UpdateScanStatus CLEAN mueve archivo de quarantine a files bucket")
    void updateScanStatus_clean_movesFile() throws Exception {
        UUID fileId = UUID.randomUUID();
        FileMetadata metadata = FileMetadata.builder()
                .id(fileId)
                .storedName("stored.pdf")
                .bucket("quarantine")
                .scanStatus(ScanStatus.PENDING)
                .ownerId(ownerId)
                .build();

        when(fileRepository.findById(fileId)).thenReturn(Optional.of(metadata));
        when(fileRepository.save(any())).thenReturn(metadata);

        fileStorageService.updateScanStatus(fileId, ScanStatus.CLEAN, "files", null);

        assertThat(metadata.getScanStatus()).isEqualTo(ScanStatus.CLEAN);
        assertThat(metadata.getBucket()).isEqualTo("files");
        verify(minioClient).copyObject(any(CopyObjectArgs.class));
        verify(minioClient).removeObject(any(RemoveObjectArgs.class));
    }

    @Test
    @DisplayName("UpdateScanStatus INFECTED solo actualiza status sin mover")
    void updateScanStatus_infected_noMove() throws Exception {
        UUID fileId = UUID.randomUUID();
        FileMetadata metadata = FileMetadata.builder()
                .id(fileId)
                .originalName("malware.pdf")
                .storedName("stored.pdf")
                .bucket("quarantine")
                .scanStatus(ScanStatus.PENDING)
                .ownerId(ownerId)
                .build();

        when(fileRepository.findById(fileId)).thenReturn(Optional.of(metadata));
        when(fileRepository.save(any())).thenReturn(metadata);

        fileStorageService.updateScanStatus(fileId, ScanStatus.INFECTED, null, "Eicar-Test-Signature");

        assertThat(metadata.getScanStatus()).isEqualTo(ScanStatus.INFECTED);
        assertThat(metadata.isDeleted()).isTrue();
        assertThat(metadata.getThreatDetail()).isEqualTo("Eicar-Test-Signature");
    }

    @Test
    @DisplayName("MoveFile cambia el folderId del archivo")
    void moveFile_success() {
        UUID fileId = UUID.randomUUID();
        UUID targetFolderId = UUID.randomUUID();
        FileMetadata metadata = FileMetadata.builder()
                .id(fileId)
                .originalName("test.pdf")
                .contentType("application/pdf")
                .sizeBytes(1024)
                .scanStatus(ScanStatus.CLEAN)
                .bucket("files")
                .ownerId(ownerId)
                .build();

        when(fileRepository.findById(fileId)).thenReturn(Optional.of(metadata));
        when(fileRepository.save(any())).thenReturn(metadata);

        FileInfoResponse result = fileStorageService.moveFile(fileId, ownerId, targetFolderId);

        assertThat(metadata.getFolderId()).isEqualTo(targetFolderId);
        verify(fileRepository).save(metadata);
    }

    @Test
    @DisplayName("PermanentDelete elimina de MinIO y base de datos")
    void permanentDelete_success() throws Exception {
        UUID fileId = UUID.randomUUID();
        FileMetadata metadata = FileMetadata.builder()
                .id(fileId)
                .storedName("stored.pdf")
                .bucket("files")
                .ownerId(ownerId)
                .build();

        when(fileRepository.findById(fileId)).thenReturn(Optional.of(metadata));

        fileStorageService.permanentDelete(fileId, ownerId);

        verify(minioClient).removeObject(any(RemoveObjectArgs.class));
        verify(fileRepository).delete(metadata);
    }

    @Test
    @DisplayName("SoftDelete bloquea archivos con escaneo pendiente")
    void softDelete_blocksPendingScan() {
        UUID fileId = UUID.randomUUID();
        FileMetadata metadata = FileMetadata.builder()
                .id(fileId)
                .originalName("pending.pdf")
                .storedName("stored.pdf")
                .bucket("quarantine")
                .scanStatus(ScanStatus.PENDING)
                .ownerId(ownerId)
                .build();

        when(fileRepository.findById(fileId)).thenReturn(Optional.of(metadata));

        assertThatThrownBy(() -> fileStorageService.softDelete(fileId, ownerId))
                .isInstanceOf(RuntimeException.class)
                .hasMessageContaining("scan is in progress");
    }
}

