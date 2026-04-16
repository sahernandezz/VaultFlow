package com.vaultflow.fileservice.repository;

import com.vaultflow.fileservice.model.FileShare;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface FileShareRepository extends JpaRepository<FileShare, UUID> {

    List<FileShare> findByFileId(UUID fileId);

    List<FileShare> findBySharedWithId(UUID sharedWithId);

    List<FileShare> findByFileIdAndOwnerId(UUID fileId, UUID ownerId);

    void deleteByFileIdAndId(UUID fileId, UUID id);
}

