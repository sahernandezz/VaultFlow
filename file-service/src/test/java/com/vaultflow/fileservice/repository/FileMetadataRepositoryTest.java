package com.vaultflow.fileservice.repository;

import com.vaultflow.fileservice.model.FileMetadata;
import com.vaultflow.fileservice.model.ScanStatus;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.orm.jpa.DataJpaTest;
import org.springframework.test.context.ActiveProfiles;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

import static org.assertj.core.api.Assertions.*;

@DataJpaTest
@ActiveProfiles("test")
class FileMetadataRepositoryTest {

    @Autowired
    private FileMetadataRepository repository;

    private final UUID ownerId = UUID.randomUUID();
    private final UUID otherOwnerId = UUID.randomUUID();
    private final UUID folderId = UUID.randomUUID();

    @BeforeEach
    void setUp() {
        repository.deleteAll();

        // Archivo en raíz, no eliminado
        repository.save(FileMetadata.builder()
                .originalName("root-file.pdf")
                .storedName("stored1.pdf")
                .contentType("application/pdf")
                .sizeBytes(1000)
                .bucket("files")
                .scanStatus(ScanStatus.CLEAN)
                .ownerId(ownerId)
                .deleted(false)
                .build());

        // Archivo en carpeta, no eliminado
        repository.save(FileMetadata.builder()
                .originalName("folder-file.png")
                .storedName("stored2.png")
                .contentType("image/png")
                .sizeBytes(2000)
                .bucket("files")
                .scanStatus(ScanStatus.CLEAN)
                .ownerId(ownerId)
                .folderId(folderId)
                .deleted(false)
                .build());

        // Archivo eliminado (papelera)
        repository.save(FileMetadata.builder()
                .originalName("deleted-file.txt")
                .storedName("stored3.txt")
                .contentType("text/plain")
                .sizeBytes(500)
                .bucket("files")
                .scanStatus(ScanStatus.CLEAN)
                .ownerId(ownerId)
                .deleted(true)
                .deletedAt(Instant.now())
                .build());

        // Archivo de otro usuario
        repository.save(FileMetadata.builder()
                .originalName("other-user.doc")
                .storedName("stored4.doc")
                .contentType("application/msword")
                .sizeBytes(3000)
                .bucket("files")
                .scanStatus(ScanStatus.PENDING)
                .ownerId(otherOwnerId)
                .deleted(false)
                .build());
    }

    @Test
    @DisplayName("findByOwnerIdAndDeletedFalseOrderByCreatedAtDesc retorna solo archivos no eliminados")
    void findByOwnerAndNotDeleted() {
        List<FileMetadata> files = repository.findByOwnerIdAndDeletedFalseOrderByCreatedAtDesc(ownerId);
        assertThat(files).hasSize(2);
        assertThat(files).allMatch(f -> !f.isDeleted());
        assertThat(files).allMatch(f -> f.getOwnerId().equals(ownerId));
    }

    @Test
    @DisplayName("findByOwnerIdAndDeletedFalseAndFolderIdIsNull retorna archivos de raíz")
    void findRootFiles() {
        List<FileMetadata> files = repository.findByOwnerIdAndDeletedFalseAndFolderIdIsNullOrderByCreatedAtDesc(ownerId);
        assertThat(files).hasSize(1);
        assertThat(files.get(0).getOriginalName()).isEqualTo("root-file.pdf");
    }

    @Test
    @DisplayName("findByOwnerIdAndDeletedFalseAndFolderId retorna archivos de una carpeta")
    void findFolderFiles() {
        List<FileMetadata> files = repository.findByOwnerIdAndDeletedFalseAndFolderIdOrderByCreatedAtDesc(ownerId, folderId);
        assertThat(files).hasSize(1);
        assertThat(files.get(0).getOriginalName()).isEqualTo("folder-file.png");
    }

    @Test
    @DisplayName("findByOwnerIdAndDeletedTrue retorna archivos en papelera")
    void findTrash() {
        List<FileMetadata> trash = repository.findByOwnerIdAndDeletedTrueOrderByDeletedAtDesc(ownerId);
        assertThat(trash).hasSize(1);
        assertThat(trash.get(0).getOriginalName()).isEqualTo("deleted-file.txt");
    }

    @Test
    @DisplayName("findByScanStatus retorna archivos por estado de escaneo")
    void findByScanStatus() {
        List<FileMetadata> pending = repository.findByScanStatus(ScanStatus.PENDING);
        assertThat(pending).hasSize(1);
        assertThat(pending.get(0).getOriginalName()).isEqualTo("other-user.doc");

        List<FileMetadata> clean = repository.findByScanStatus(ScanStatus.CLEAN);
        assertThat(clean).hasSize(3);
    }

    @Test
    @DisplayName("countByOwnerId cuenta solo archivos no eliminados del propietario")
    void countByOwner() {
        long count = repository.countByOwnerId(ownerId);
        assertThat(count).isEqualTo(2);
    }

    @Test
    @DisplayName("totalSizeByOwnerId suma bytes de todos los archivos del propietario incluyendo papelera")
    void totalSizeByOwner() {
        long totalSize = repository.totalSizeByOwnerId(ownerId);
        assertThat(totalSize).isEqualTo(3500); // 1000 + 2000 + 500 (papelera)
    }

    @Test
    @DisplayName("totalSizeByOwnerId devuelve 0 para usuario sin archivos")
    void totalSizeByOwner_noFiles() {
        long totalSize = repository.totalSizeByOwnerId(UUID.randomUUID());
        assertThat(totalSize).isEqualTo(0);
    }

    @Test
    @DisplayName("findByBucketAndCreatedAtBefore retorna archivos viejos en un bucket")
    void findByBucketAndCreatedBefore() {
        // Todos los archivos fueron creados "ahora", buscar antes de "futuro" los encuentra
        List<FileMetadata> files = repository.findByBucketAndCreatedAtBefore("files", Instant.now().plusSeconds(60));
        assertThat(files).hasSizeGreaterThanOrEqualTo(3);
    }
}

