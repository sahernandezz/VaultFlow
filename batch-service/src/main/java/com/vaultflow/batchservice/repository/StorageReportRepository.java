package com.vaultflow.batchservice.repository;

import com.vaultflow.batchservice.model.StorageReport;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.UUID;

public interface StorageReportRepository extends JpaRepository<StorageReport, UUID> {
    List<StorageReport> findByOwnerIdOrderByGeneratedAtDesc(UUID ownerId);
    List<StorageReport> findAllByOrderByGeneratedAtDesc();
}
