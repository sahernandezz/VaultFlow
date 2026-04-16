package com.vaultflow.batchservice.report;

import com.itextpdf.kernel.colors.ColorConstants;
import com.itextpdf.kernel.colors.DeviceRgb;
import com.itextpdf.kernel.font.PdfFont;
import com.itextpdf.kernel.font.PdfFontFactory;
import com.itextpdf.kernel.geom.PageSize;
import com.itextpdf.kernel.pdf.PdfDocument;
import com.itextpdf.kernel.pdf.PdfWriter;
import com.itextpdf.layout.Document;
import com.itextpdf.layout.borders.Border;
import com.itextpdf.layout.borders.SolidBorder;
import com.itextpdf.layout.element.Cell;
import com.itextpdf.layout.element.Paragraph;
import com.itextpdf.layout.element.Table;
import com.itextpdf.layout.properties.TextAlignment;
import com.itextpdf.layout.properties.UnitValue;
import com.itextpdf.layout.properties.VerticalAlignment;
import com.itextpdf.io.font.constants.StandardFonts;
import com.vaultflow.batchservice.dto.StorageReportDTO;
import io.minio.MinioClient;
import io.minio.PutObjectArgs;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.time.Instant;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.List;

@Slf4j
@Service
@RequiredArgsConstructor
public class ITextReportService {

    private final MinioClient minioClient;

    public enum ReportFormat { PDF, CSV }

    // VaultFlow purple palette
    private static final DeviceRgb PURPLE_DARK  = new DeviceRgb(88, 28, 135);   // #581C87
    private static final DeviceRgb PURPLE_MID   = new DeviceRgb(126, 34, 206);  // #7E22CE
    private static final DeviceRgb PURPLE_LIGHT = new DeviceRgb(243, 232, 255); // #F3E8FF
    private static final DeviceRgb GRAY_TEXT    = new DeviceRgb(75, 85, 99);    // #4B5563
    private static final DeviceRgb GRAY_BORDER  = new DeviceRgb(229, 231, 235); // #E5E7EB
    private static final DeviceRgb WHITE        = new DeviceRgb(255, 255, 255);
    private static final DeviceRgb RED_BADGE    = new DeviceRgb(239, 68, 68);   // #EF4444
    private static final DeviceRgb GREEN_BADGE  = new DeviceRgb(34, 197, 94);   // #22C55E

    /**
     * Generate a storage report and upload to MinIO.
     *
     * @return the MinIO object path
     */
    public String generateStorageReport(List<StorageReportDTO> data, ReportFormat format) {
        try {
            byte[] reportBytes = switch (format) {
                case PDF -> generatePdf(data);
                case CSV -> generateCsv(data);
            };

            String extension = format.name().toLowerCase();
            String objectName = "storage-report-" + System.currentTimeMillis() + "." + extension;

            minioClient.putObject(PutObjectArgs.builder()
                    .bucket("reports")
                    .object(objectName)
                    .stream(new ByteArrayInputStream(reportBytes), reportBytes.length, -1)
                    .contentType(getContentType(format))
                    .build());

            log.info("Report generated and uploaded: reports/{}", objectName);
            return "reports/" + objectName;

        } catch (Exception e) {
            log.error("Report generation failed", e);
            throw new RuntimeException("Report generation failed: " + e.getMessage(), e);
        }
    }

    private byte[] generatePdf(List<StorageReportDTO> data) {
        try (ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            PdfWriter writer = new PdfWriter(out);
            PdfDocument pdfDoc = new PdfDocument(writer);
            Document doc = new Document(pdfDoc, PageSize.A4);
            doc.setMargins(40, 40, 50, 40);

            PdfFont bold = PdfFontFactory.createFont(StandardFonts.HELVETICA_BOLD);
            PdfFont regular = PdfFontFactory.createFont(StandardFonts.HELVETICA);
            PdfFont italic = PdfFontFactory.createFont(StandardFonts.HELVETICA_OBLIQUE);

            // ── Title ──
            doc.add(new Paragraph("VaultFlow Storage Report")
                    .setFont(bold)
                    .setFontSize(22)
                    .setFontColor(PURPLE_DARK)
                    .setTextAlignment(TextAlignment.CENTER)
                    .setMarginBottom(4));

            // ── Subtitle with date ──
            String generatedDate = DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm:ss")
                    .withZone(ZoneId.systemDefault())
                    .format(Instant.now());
            doc.add(new Paragraph("Generated: " + generatedDate)
                    .setFont(italic)
                    .setFontSize(10)
                    .setFontColor(GRAY_TEXT)
                    .setTextAlignment(TextAlignment.CENTER)
                    .setMarginBottom(20));

            // ── Summary bar ──
            int totalFiles = data.stream().mapToInt(StorageReportDTO::getTotalFiles).sum();
            long totalBytes = data.stream().mapToLong(StorageReportDTO::getTotalBytes).sum();
            int totalClean = data.stream().mapToInt(StorageReportDTO::getCleanFiles).sum();
            int totalInfected = data.stream().mapToInt(StorageReportDTO::getInfectedFiles).sum();

            Table summary = new Table(UnitValue.createPercentArray(4)).useAllAvailableWidth();
            summary.setMarginBottom(20);

            addSummaryCell(summary, "Total Users", String.valueOf(data.size()), PURPLE_MID, bold, regular);
            addSummaryCell(summary, "Total Files", String.valueOf(totalFiles), PURPLE_MID, bold, regular);
            addSummaryCell(summary, "Storage Used", formatBytes(totalBytes), PURPLE_MID, bold, regular);
            addSummaryCell(summary, "Threat Ratio",
                    totalFiles > 0 ? String.format("%.1f%%", totalInfected * 100.0 / totalFiles) : "0%",
                    totalInfected > 0 ? RED_BADGE : GREEN_BADGE, bold, regular);

            doc.add(summary);

            // ── Data table ──
            String[] headers = {"Username", "Files", "Size (MB)", "Clean", "Infected", "Pending"};
            float[] colWidths = {3f, 1.2f, 1.5f, 1.2f, 1.2f, 1.2f};

            Table table = new Table(UnitValue.createPercentArray(colWidths)).useAllAvailableWidth();

            // Header row
            for (String h : headers) {
                Cell cell = new Cell()
                        .add(new Paragraph(h).setFont(bold).setFontSize(9).setFontColor(WHITE))
                        .setBackgroundColor(PURPLE_DARK)
                        .setTextAlignment(TextAlignment.CENTER)
                        .setVerticalAlignment(VerticalAlignment.MIDDLE)
                        .setPadding(8)
                        .setBorder(Border.NO_BORDER);
                table.addHeaderCell(cell);
            }

            // Data rows
            boolean alternate = false;
            for (StorageReportDTO dto : data) {
                DeviceRgb rowBg = alternate ? PURPLE_LIGHT : WHITE;
                addDataCell(table, dto.getUsername(), regular, rowBg, TextAlignment.LEFT);
                addDataCell(table, String.valueOf(dto.getTotalFiles()), regular, rowBg, TextAlignment.CENTER);
                addDataCell(table, String.format("%.2f", dto.getTotalBytes() / 1_048_576.0), regular, rowBg, TextAlignment.CENTER);
                addDataCell(table, String.valueOf(dto.getCleanFiles()), regular, rowBg, TextAlignment.CENTER);

                // Infected — red highlight if > 0
                Cell infectedCell = new Cell()
                        .add(new Paragraph(String.valueOf(dto.getInfectedFiles()))
                                .setFont(regular).setFontSize(9)
                                .setFontColor(dto.getInfectedFiles() > 0 ? RED_BADGE : GRAY_TEXT))
                        .setBackgroundColor(rowBg)
                        .setTextAlignment(TextAlignment.CENTER)
                        .setVerticalAlignment(VerticalAlignment.MIDDLE)
                        .setPadding(6)
                        .setBorderBottom(new SolidBorder(GRAY_BORDER, 0.5f))
                        .setBorderLeft(Border.NO_BORDER)
                        .setBorderRight(Border.NO_BORDER)
                        .setBorderTop(Border.NO_BORDER);
                table.addCell(infectedCell);

                addDataCell(table, String.valueOf(dto.getPendingFiles()), regular, rowBg, TextAlignment.CENTER);
                alternate = !alternate;
            }

            doc.add(table);

            // ── Footer ──
            doc.add(new Paragraph("VaultFlow • Secure File Management")
                    .setFont(italic)
                    .setFontSize(8)
                    .setFontColor(GRAY_TEXT)
                    .setTextAlignment(TextAlignment.CENTER)
                    .setMarginTop(30));

            doc.close();
            return out.toByteArray();

        } catch (Exception e) {
            throw new RuntimeException("PDF generation failed", e);
        }
    }

    private byte[] generateCsv(List<StorageReportDTO> data) {
        StringBuilder sb = new StringBuilder();
        sb.append("Username,Total Files,Size (Bytes),Clean,Infected,Pending\n");
        for (StorageReportDTO dto : data) {
            sb.append(String.format("%s,%d,%d,%d,%d,%d%n",
                    dto.getUsername(),
                    dto.getTotalFiles(),
                    dto.getTotalBytes(),
                    dto.getCleanFiles(),
                    dto.getInfectedFiles(),
                    dto.getPendingFiles()));
        }
        return sb.toString().getBytes();
    }

    private void addSummaryCell(Table table, String label, String value,
                                DeviceRgb accentColor, PdfFont bold, PdfFont regular) {
        Cell cell = new Cell()
                .add(new Paragraph(label).setFont(regular).setFontSize(8).setFontColor(GRAY_TEXT))
                .add(new Paragraph(value).setFont(bold).setFontSize(16).setFontColor(accentColor))
                .setTextAlignment(TextAlignment.CENTER)
                .setPadding(10)
                .setBorder(new SolidBorder(GRAY_BORDER, 0.5f));
        table.addCell(cell);
    }

    private void addDataCell(Table table, String text, PdfFont font,
                             DeviceRgb bgColor, TextAlignment alignment) {
        Cell cell = new Cell()
                .add(new Paragraph(text).setFont(font).setFontSize(9).setFontColor(GRAY_TEXT))
                .setBackgroundColor(bgColor)
                .setTextAlignment(alignment)
                .setVerticalAlignment(VerticalAlignment.MIDDLE)
                .setPadding(6)
                .setBorderBottom(new SolidBorder(GRAY_BORDER, 0.5f))
                .setBorderLeft(Border.NO_BORDER)
                .setBorderRight(Border.NO_BORDER)
                .setBorderTop(Border.NO_BORDER);
        table.addCell(cell);
    }

    private String formatBytes(long bytes) {
        if (bytes < 1024) return bytes + " B";
        if (bytes < 1_048_576) return String.format("%.1f KB", bytes / 1024.0);
        if (bytes < 1_073_741_824) return String.format("%.1f MB", bytes / 1_048_576.0);
        return String.format("%.2f GB", bytes / 1_073_741_824.0);
    }

    private String getContentType(ReportFormat format) {
        return switch (format) {
            case PDF -> "application/pdf";
            case CSV -> "text/csv";
        };
    }
}

