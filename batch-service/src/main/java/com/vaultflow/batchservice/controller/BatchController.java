package com.vaultflow.batchservice.controller;

import com.vaultflow.batchservice.model.StorageReport;
import com.vaultflow.batchservice.repository.StorageReportRepository;
import io.minio.GetObjectArgs;
import io.minio.MinioClient;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.batch.core.Job;
import org.springframework.batch.core.JobParameters;
import org.springframework.batch.core.JobParametersBuilder;
import org.springframework.batch.core.launch.JobLauncher;
import org.springframework.core.io.InputStreamResource;
import org.springframework.http.*;
import org.springframework.web.bind.annotation.*;

import java.io.InputStream;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@Slf4j
@RestController
@RequestMapping("/api/batch")
@RequiredArgsConstructor
public class BatchController {

    private final JobLauncher jobLauncher;
    private final Job storageReportJob;
    private final StorageReportRepository reportRepository;
    private final MinioClient minioClient;


    @PostMapping("/jobs/storage-report")
    public ResponseEntity<Map<String, String>> runStorageReport(
            @RequestHeader(value = "X-User-Role", defaultValue = "") String role) {
        if (!isRoot(role)) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(Map.of("error", "Only ROOT users can generate reports"));
        }
        return launchJob(storageReportJob, "storage-report-job");
    }

    @GetMapping("/reports")
    public ResponseEntity<List<StorageReport>> listReports(
            @RequestHeader(value = "X-User-Id", required = false) UUID userId,
            @RequestHeader(value = "X-User-Role", defaultValue = "") String role) {
        if (isRoot(role)) {
            // ROOT sees all reports
            return ResponseEntity.ok(reportRepository.findAllByOrderByGeneratedAtDesc());
        }
        if (userId == null) {
            return ResponseEntity.ok(List.of());
        }
        return ResponseEntity.ok(reportRepository.findByOwnerIdOrderByGeneratedAtDesc(userId));
    }

    @GetMapping("/reports/{reportId}/download")
    public ResponseEntity<?> downloadReport(
            @PathVariable UUID reportId,
            @RequestHeader(value = "X-User-Id", required = false) UUID userId,
            @RequestHeader(value = "X-User-Role", defaultValue = "") String role) {
        StorageReport report = reportRepository.findById(reportId)
                .orElseThrow(() -> new RuntimeException("Report not found"));

        // Non-ROOT users can only download their own reports
        if (!isRoot(role) && (userId == null || !userId.equals(report.getOwnerId()))) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(Map.of("error", "Access denied"));
        }

        try {
            String[] parts = report.getReportPath().split("/", 2);
            InputStream stream = minioClient.getObject(GetObjectArgs.builder()
                    .bucket(parts[0])
                    .object(parts[1])
                    .build());

            String contentType = report.getReportPath().endsWith(".pdf")
                    ? "application/pdf"
                    : "application/octet-stream";

            return ResponseEntity.ok()
                    .contentType(MediaType.parseMediaType(contentType))
                    .header(HttpHeaders.CONTENT_DISPOSITION,
                            "attachment; filename=\"" + parts[1] + "\"")
                    .body(new InputStreamResource(stream));
        } catch (Exception e) {
            throw new RuntimeException("Download failed: " + e.getMessage(), e);
        }
    }

    @GetMapping("/jobs/status")
    public ResponseEntity<Map<String, String>> status() {
        return ResponseEntity.ok(Map.of("status", "UP", "service", "batch-service"));
    }

    private boolean isRoot(String role) {
        return "ROLE_ROOT".equals(role) || "ROOT".equals(role);
    }

    private ResponseEntity<Map<String, String>> launchJob(Job job, String name) {
        try {
            JobParameters params = new JobParametersBuilder()
                    .addLong("timestamp", System.currentTimeMillis())
                    .toJobParameters();
            var execution = jobLauncher.run(job, params);
            log.info("Job {} launched, executionId={}", name, execution.getId());
            return ResponseEntity.ok(Map.of(
                    "job", name,
                    "executionId", execution.getId().toString(),
                    "status", execution.getStatus().toString()
            ));
        } catch (Exception e) {
            log.error("Failed to launch job {}", name, e);
            return ResponseEntity.internalServerError().body(Map.of(
                    "error", e.getMessage()
            ));
        }
    }
}
