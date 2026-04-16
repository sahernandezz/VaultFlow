package com.vaultflow.fileservice.repository;

import com.vaultflow.fileservice.model.FileMetadata;
import com.vaultflow.fileservice.model.ScanStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

public interface FileMetadataRepository extends JpaRepository<FileMetadata, UUID> {

    List<FileMetadata> findByOwnerIdOrderByCreatedAtDesc(UUID ownerId);

    List<FileMetadata> findByOwnerIdAndDeletedFalseOrderByCreatedAtDesc(UUID ownerId);

    List<FileMetadata> findByOwnerIdAndDeletedFalseAndFolderIdIsNullOrderByCreatedAtDesc(UUID ownerId);

    List<FileMetadata> findByOwnerIdAndDeletedFalseAndFolderIdOrderByCreatedAtDesc(UUID ownerId, UUID folderId);

    List<FileMetadata> findByOwnerIdAndDeletedTrueOrderByDeletedAtDesc(UUID ownerId);

    List<FileMetadata> findByScanStatus(ScanStatus scanStatus);

    List<FileMetadata> findByScanStatusOrderByDeletedAtDesc(ScanStatus scanStatus);

    List<FileMetadata> findByBucketAndCreatedAtBefore(String bucket, Instant before);

    @Query("SELECT COUNT(f) FROM FileMetadata f WHERE f.ownerId = :ownerId AND f.deleted = false AND f.scanStatus <> com.vaultflow.fileservice.model.ScanStatus.INFECTED")
    long countByOwnerId(UUID ownerId);

    @Query("SELECT COALESCE(SUM(f.sizeBytes), 0) FROM FileMetadata f WHERE f.ownerId = :ownerId AND f.scanStatus <> com.vaultflow.fileservice.model.ScanStatus.INFECTED")
    long totalSizeByOwnerId(UUID ownerId);
}

