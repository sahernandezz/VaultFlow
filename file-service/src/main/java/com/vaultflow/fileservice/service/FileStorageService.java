package com.vaultflow.fileservice.service;

import com.vaultflow.fileservice.dto.FileEvent;
import com.vaultflow.fileservice.dto.FileInfoResponse;
import com.vaultflow.fileservice.model.FileMetadata;
import com.vaultflow.fileservice.model.ScanStatus;
import com.vaultflow.fileservice.repository.FileMetadataRepository;
import io.minio.*;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import net.lingala.zip4j.ZipFile;
import net.lingala.zip4j.model.ZipParameters;
import net.lingala.zip4j.model.enums.AesKeyStrength;
import net.lingala.zip4j.model.enums.CompressionMethod;
import net.lingala.zip4j.model.enums.EncryptionMethod;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.InputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.security.MessageDigest;
import java.time.Instant;
import java.util.HexFormat;
import java.util.List;
import java.util.UUID;

@Slf4j
@Service
@RequiredArgsConstructor
public class FileStorageService {

    private final MinioClient minioClient;
    private final FileMetadataRepository fileRepository;
    private final KafkaProducerService kafkaProducer;

    @Value("${minio.buckets.quarantine}")
    private String quarantineBucket;

    @Value("${minio.buckets.files}")
    private String filesBucket;

    @Value("${quarantine.zip-password}")
    private String quarantineZipPassword;

    /**
     * Upload a file: store in quarantine bucket, persist metadata,
     * and publish Kafka event for antivirus scanning.
     */
    public FileInfoResponse upload(MultipartFile file, UUID ownerId, UUID folderId) {
        try {
            String storedName = UUID.randomUUID() + "_" + file.getOriginalFilename();

            // Calculate SHA-256 checksum
            byte[] bytes = file.getBytes();
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            String checksum = HexFormat.of().formatHex(digest.digest(bytes));

            // Upload to MinIO quarantine bucket
            minioClient.putObject(PutObjectArgs.builder()
                    .bucket(quarantineBucket)
                    .object(storedName)
                    .stream(file.getInputStream(), file.getSize(), -1)
                    .contentType(file.getContentType())
                    .build());

            log.info("File uploaded to MinIO quarantine: {}", storedName);

            // Persist metadata
            FileMetadata metadata = FileMetadata.builder()
                    .originalName(file.getOriginalFilename())
                    .storedName(storedName)
                    .contentType(file.getContentType())
                    .sizeBytes(file.getSize())
                    .bucket(quarantineBucket)
                    .scanStatus(ScanStatus.PENDING)
                    .ownerId(ownerId)
                    .checksumSha256(checksum)
                    .folderId(folderId)
                    .build();

            metadata = fileRepository.save(metadata);

            // Publish Kafka event
            kafkaProducer.sendFileUploaded(FileEvent.builder()
                    .fileId(metadata.getId())
                    .storedName(storedName)
                    .bucket(quarantineBucket)
                    .originalName(file.getOriginalFilename())
                    .contentType(file.getContentType())
                    .sizeBytes(file.getSize())
                    .ownerId(ownerId)
                    .checksumSha256(checksum)
                    .build());

            return toResponse(metadata);

        } catch (Exception e) {
            log.error("File upload failed", e);
            throw new RuntimeException("File upload failed: " + e.getMessage(), e);
        }
    }

    /**
     * Download a file from MinIO.
     */
    public InputStream download(UUID fileId, UUID ownerId) {
        FileMetadata metadata = fileRepository.findById(fileId)
                .orElseThrow(() -> new RuntimeException("File not found"));

        if (!metadata.getOwnerId().equals(ownerId)) {
            throw new RuntimeException("Access denied");
        }

        try {
            return minioClient.getObject(GetObjectArgs.builder()
                    .bucket(metadata.getBucket())
                    .object(metadata.getStoredName())
                    .build());
        } catch (Exception e) {
            throw new RuntimeException("Download failed: " + e.getMessage(), e);
        }
    }

    /**
     * List all non-deleted files for a given owner (optionally filtered by folder).
     */
    public List<FileInfoResponse> listFiles(UUID ownerId, UUID folderId) {
        List<FileMetadata> files;
        if (folderId != null) {
            files = fileRepository.findByOwnerIdAndDeletedFalseAndFolderIdOrderByCreatedAtDesc(ownerId, folderId);
        } else {
            files = fileRepository.findByOwnerIdAndDeletedFalseAndFolderIdIsNullOrderByCreatedAtDesc(ownerId);
        }
        return files.stream()
                .filter(f -> f.getScanStatus() != ScanStatus.INFECTED)
                .map(this::toResponse).toList();
    }

    /**
     * List all non-deleted files regardless of folder.
     */
    public List<FileInfoResponse> listAllFiles(UUID ownerId) {
        return fileRepository.findByOwnerIdAndDeletedFalseOrderByCreatedAtDesc(ownerId).stream()
                .filter(f -> f.getScanStatus() != ScanStatus.INFECTED)
                .map(this::toResponse)
                .toList();
    }

    /**
     * Get single file info.
     */
    public FileInfoResponse getFileInfo(UUID fileId, UUID ownerId) {
        FileMetadata metadata = fileRepository.findById(fileId)
                .orElseThrow(() -> new RuntimeException("File not found"));
        if (!metadata.getOwnerId().equals(ownerId)) {
            throw new RuntimeException("Access denied");
        }
        return toResponse(metadata);
    }

    /**
     * Soft-delete a file (move to trash).
     */
    public void softDelete(UUID fileId, UUID ownerId) {
        FileMetadata metadata = fileRepository.findById(fileId)
                .orElseThrow(() -> new RuntimeException("File not found"));
        if (!metadata.getOwnerId().equals(ownerId)) {
            throw new RuntimeException("Access denied");
        }
        if (metadata.getScanStatus() == ScanStatus.PENDING || metadata.getScanStatus() == ScanStatus.SCANNING) {
            throw new RuntimeException("Cannot delete file while scan is in progress");
        }
        metadata.setDeleted(true);
        metadata.setDeletedAt(Instant.now());
        fileRepository.save(metadata);
        log.info("File soft-deleted: {}", metadata.getOriginalName());
    }

    /**
     * Restore a file from trash.
     */
    public void restore(UUID fileId, UUID ownerId) {
        FileMetadata metadata = fileRepository.findById(fileId)
                .orElseThrow(() -> new RuntimeException("File not found"));
        if (!metadata.getOwnerId().equals(ownerId)) {
            throw new RuntimeException("Access denied");
        }
        // Cannot restore infected files — the content was deleted from storage
        if (metadata.getScanStatus() == ScanStatus.INFECTED) {
            throw new RuntimeException("No se puede restaurar un archivo infectado");
        }
        metadata.setDeleted(false);
        metadata.setDeletedAt(null);
        fileRepository.save(metadata);
        log.info("File restored: {}", metadata.getOriginalName());
    }

    /**
     * List trashed files.
     */
    public List<FileInfoResponse> listTrash(UUID ownerId) {
        return fileRepository.findByOwnerIdAndDeletedTrueOrderByDeletedAtDesc(ownerId).stream()
                .filter(f -> f.getScanStatus() != ScanStatus.INFECTED)
                .map(this::toResponse)
                .toList();
    }

    /**
     * Permanently delete a file from MinIO and the database.
     */
    public void permanentDelete(UUID fileId, UUID ownerId) {
        FileMetadata metadata = fileRepository.findById(fileId)
                .orElseThrow(() -> new RuntimeException("File not found"));
        if (!metadata.getOwnerId().equals(ownerId)) {
            throw new RuntimeException("Access denied");
        }

        try {
            minioClient.removeObject(RemoveObjectArgs.builder()
                    .bucket(metadata.getBucket())
                    .object(metadata.getStoredName())
                    .build());
            fileRepository.delete(metadata);
            log.info("File permanently deleted: {} from bucket {}", metadata.getStoredName(), metadata.getBucket());
        } catch (Exception e) {
            throw new RuntimeException("Delete failed: " + e.getMessage(), e);
        }
    }

    /**
     * Delete a file — now performs soft delete by default.
     */
    public void delete(UUID fileId, UUID ownerId) {
        softDelete(fileId, ownerId);
    }

    /**
     * Download quarantined (encrypted ZIP) file — ROOT only.
     */
    public InputStream downloadQuarantine(UUID fileId) {
        FileMetadata metadata = fileRepository.findById(fileId)
                .orElseThrow(() -> new RuntimeException("File not found"));
        try {
            return minioClient.getObject(GetObjectArgs.builder()
                    .bucket(metadata.getBucket())
                    .object(metadata.getStoredName())
                    .build());
        } catch (Exception e) {
            throw new RuntimeException("Quarantine download failed: " + e.getMessage(), e);
        }
    }

    /**
     * Permanently delete a file by system (no ownership check) — ROOT only.
     */
    public void permanentDeleteBySystem(FileMetadata metadata) {
        try {
            minioClient.removeObject(RemoveObjectArgs.builder()
                    .bucket(metadata.getBucket())
                    .object(metadata.getStoredName())
                    .build());
        } catch (Exception e) {
            log.warn("File not found in storage, removing record only: {}", metadata.getStoredName());
        }
        fileRepository.delete(metadata);
        log.info("Quarantined file permanently deleted: {}", metadata.getStoredName());
    }

    /**
     * Move a file to a different folder.
     */
    public FileInfoResponse moveFile(UUID fileId, UUID ownerId, UUID targetFolderId) {
        FileMetadata metadata = fileRepository.findById(fileId)
                .orElseThrow(() -> new RuntimeException("File not found"));
        if (!metadata.getOwnerId().equals(ownerId)) {
            throw new RuntimeException("Access denied");
        }
        metadata.setFolderId(targetFolderId);
        fileRepository.save(metadata);
        return toResponse(metadata);
    }

    /**
     * Update scan status — called internally via Kafka consumer events.
     */
    public void updateScanStatus(UUID fileId, ScanStatus status, String targetBucket, String threatDetail) {
        FileMetadata metadata = fileRepository.findById(fileId)
                .orElseThrow(() -> new RuntimeException("File not found: " + fileId));

        if (threatDetail != null) {
            metadata.setThreatDetail(threatDetail);
        }

        if (status == ScanStatus.CLEAN && targetBucket != null) {
            try {
                // Move from quarantine to files bucket
                minioClient.copyObject(CopyObjectArgs.builder()
                        .bucket(targetBucket)
                        .object(metadata.getStoredName())
                        .source(CopySource.builder()
                                .bucket(metadata.getBucket())
                                .object(metadata.getStoredName())
                                .build())
                        .build());

                // Remove from quarantine
                minioClient.removeObject(RemoveObjectArgs.builder()
                        .bucket(metadata.getBucket())
                        .object(metadata.getStoredName())
                        .build());

                metadata.setBucket(targetBucket);
                log.info("File moved to clean bucket: {}", metadata.getStoredName());
            } catch (Exception e) {
                log.error("Failed to move file to clean bucket", e);
            }
        }

        if (status == ScanStatus.INFECTED) {
            // Encrypt infected file into a password-protected ZIP (AES-256) for audit trail
            try {
                // Download original from quarantine
                InputStream infectedStream = minioClient.getObject(GetObjectArgs.builder()
                        .bucket(metadata.getBucket())
                        .object(metadata.getStoredName())
                        .build());

                // Write to temp file
                Path tempDir = Files.createTempDirectory("vf-quarantine-");
                Path tempFile = tempDir.resolve(metadata.getOriginalName());
                Files.copy(infectedStream, tempFile);
                infectedStream.close();

                // Create encrypted ZIP
                Path zipPath = tempDir.resolve(metadata.getStoredName() + ".quarantine.zip");
                ZipParameters zipParams = new ZipParameters();
                zipParams.setCompressionMethod(CompressionMethod.DEFLATE);
                zipParams.setEncryptFiles(true);
                zipParams.setEncryptionMethod(EncryptionMethod.AES);
                zipParams.setAesKeyStrength(AesKeyStrength.KEY_STRENGTH_256);

                try (ZipFile zipFile = new ZipFile(zipPath.toFile(), quarantineZipPassword.toCharArray())) {
                    zipFile.addFile(tempFile.toFile(), zipParams);
                }

                // Upload encrypted ZIP to quarantine bucket replacing the original
                String quarantineObjectName = metadata.getStoredName() + ".quarantine.zip";
                minioClient.putObject(PutObjectArgs.builder()
                        .bucket(quarantineBucket)
                        .object(quarantineObjectName)
                        .stream(Files.newInputStream(zipPath), Files.size(zipPath), -1)
                        .contentType("application/zip")
                        .build());

                // Delete original unencrypted file from quarantine
                minioClient.removeObject(RemoveObjectArgs.builder()
                        .bucket(metadata.getBucket())
                        .object(metadata.getStoredName())
                        .build());

                // Clean up temp files
                Files.deleteIfExists(tempFile);
                Files.deleteIfExists(zipPath);
                Files.deleteIfExists(tempDir);

                // Update metadata to point to the encrypted ZIP
                metadata.setStoredName(quarantineObjectName);
                metadata.setBucket(quarantineBucket);
                log.warn("Infected file encrypted and quarantined: {} → {}", metadata.getOriginalName(), quarantineObjectName);

            } catch (Exception e) {
                log.error("Failed to encrypt infected file, deleting instead", e);
                // Fallback: delete if encryption fails
                try {
                    minioClient.removeObject(RemoveObjectArgs.builder()
                            .bucket(metadata.getBucket())
                            .object(metadata.getStoredName())
                            .build());
                } catch (Exception ex) {
                    log.error("Failed to delete infected file", ex);
                }
                metadata.setBucket("deleted");
            }
            // Auto soft-delete so it doesn't appear in the file explorer
            metadata.setDeleted(true);
            metadata.setDeletedAt(Instant.now());
        }

        metadata.setScanStatus(status);
        fileRepository.save(metadata);
    }

    private FileInfoResponse toResponse(FileMetadata m) {
        return FileInfoResponse.builder()
                .id(m.getId())
                .originalName(m.getOriginalName())
                .contentType(m.getContentType())
                .sizeBytes(m.getSizeBytes())
                .scanStatus(m.getScanStatus())
                .bucket(m.getBucket())
                .folderId(m.getFolderId())
                .deleted(m.isDeleted())
                .deletedAt(m.getDeletedAt())
                .createdAt(m.getCreatedAt())
                .threatDetail(m.getThreatDetail())
                .ownerId(m.getOwnerId())
                .build();
    }
}

