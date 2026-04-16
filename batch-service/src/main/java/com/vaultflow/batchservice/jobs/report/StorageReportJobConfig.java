package com.vaultflow.batchservice.jobs.report;

import com.vaultflow.batchservice.dto.StorageReportDTO;
import com.vaultflow.batchservice.model.StorageReport;
import com.vaultflow.batchservice.report.ITextReportService;
import com.vaultflow.batchservice.repository.StorageReportRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.batch.core.Job;
import org.springframework.batch.core.Step;
import org.springframework.batch.core.job.builder.JobBuilder;
import org.springframework.batch.core.repository.JobRepository;
import org.springframework.batch.core.step.builder.StepBuilder;
import org.springframework.batch.core.step.tasklet.Tasklet;
import org.springframework.batch.repeat.RepeatStatus;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.transaction.PlatformTransactionManager;

import java.util.List;
import java.util.UUID;

/**
 * Storage Report Job: aggregates metrics per user and generates PDF via iText.
 */
@Slf4j
@Configuration
@RequiredArgsConstructor
public class StorageReportJobConfig {

    private final JobRepository jobRepository;
    private final PlatformTransactionManager transactionManager;
    private final JdbcTemplate jdbcTemplate;
    private final ITextReportService iTextReportService;
    private final StorageReportRepository storageReportRepository;

    @Bean
    public Job storageReportJob() {
        return new JobBuilder("storage-report-job", jobRepository)
                .start(aggregateMetricsStep())
                .next(generateReportStep())
                .build();
    }

    @Bean
    public Step aggregateMetricsStep() {
        return new StepBuilder("aggregate-metrics-step", jobRepository)
                .tasklet(aggregateMetricsTasklet(), transactionManager)
                .build();
    }

    @Bean
    public Step generateReportStep() {
        return new StepBuilder("generate-report-step", jobRepository)
                .tasklet(generateReportTasklet(), transactionManager)
                .build();
    }

    @Bean
    public Tasklet aggregateMetricsTasklet() {
        return (contribution, chunkContext) -> {
            log.info("Aggregating storage metrics per user...");

            List<StorageReportDTO> metrics = jdbcTemplate.query(
                    """
                    SELECT f.owner_id,
                           COALESCE(u.username, 'unknown') as username,
                           COUNT(*) as total_files,
                           COALESCE(SUM(f.size_bytes), 0) as total_bytes,
                           COUNT(*) FILTER (WHERE f.scan_status = 'CLEAN') as clean_files,
                           COUNT(*) FILTER (WHERE f.scan_status = 'INFECTED') as infected_files,
                           COUNT(*) FILTER (WHERE f.scan_status = 'PENDING') as pending_files
                    FROM file_service.files f
                    LEFT JOIN gateway.users u ON f.owner_id = u.id
                    GROUP BY f.owner_id, u.username
                    """,
                    (rs, rowNum) -> StorageReportDTO.builder()
                            .ownerId(UUID.fromString(rs.getString("owner_id")))
                            .username(rs.getString("username"))
                            .totalFiles(rs.getInt("total_files"))
                            .totalBytes(rs.getLong("total_bytes"))
                            .cleanFiles(rs.getInt("clean_files"))
                            .infectedFiles(rs.getInt("infected_files"))
                            .pendingFiles(rs.getInt("pending_files"))
                            .build()
            );

            // Store in execution context for next step
            chunkContext.getStepContext()
                    .getStepExecution()
                    .getJobExecution()
                    .getExecutionContext()
                    .put("metricsCount", metrics.size());

            // Store metrics in a shared holder
            MetricsHolder.set(metrics);

            log.info("Aggregated metrics for {} users", metrics.size());
            return RepeatStatus.FINISHED;
        };
    }

    @Bean
    public Tasklet generateReportTasklet() {
        return (contribution, chunkContext) -> {
            List<StorageReportDTO> metrics = MetricsHolder.get();

            if (metrics == null || metrics.isEmpty()) {
                log.warn("No metrics data to generate report");
                return RepeatStatus.FINISHED;
            }

            log.info("Generating storage report with {} user records...", metrics.size());

            // Generate PDF report per user
            for (StorageReportDTO dto : metrics) {
                // We pass just this user's data to the report service
                String reportPath = iTextReportService.generateStorageReport(
                        List.of(dto), ITextReportService.ReportFormat.PDF);

                // Save report metadata
                storageReportRepository.save(StorageReport.builder()
                        .ownerId(dto.getOwnerId())
                        .totalFiles(dto.getTotalFiles())
                        .totalBytes(dto.getTotalBytes())
                        .reportPath(reportPath)
                        .build());
            }

            log.info("Storage reports generated for {} users", metrics.size());
            MetricsHolder.clear();
            return RepeatStatus.FINISHED;
        };
    }

    /**
     * Simple thread-local holder to pass data between steps.
     */
    static class MetricsHolder {
        private static List<StorageReportDTO> data;
        static void set(List<StorageReportDTO> d) { data = d; }
        static List<StorageReportDTO> get() { return data; }
        static void clear() { data = null; }
    }
}
