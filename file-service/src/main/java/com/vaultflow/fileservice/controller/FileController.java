package com.vaultflow.fileservice.controller;

import com.vaultflow.fileservice.dto.*;
import com.vaultflow.fileservice.model.FileMetadata;
import com.vaultflow.fileservice.model.FileShare;
import com.vaultflow.fileservice.model.Folder;
import com.vaultflow.fileservice.model.ScanStatus;
import com.vaultflow.fileservice.repository.FileMetadataRepository;
import com.vaultflow.fileservice.repository.FileShareRepository;
import com.vaultflow.fileservice.repository.FolderRepository;
import com.vaultflow.fileservice.repository.GatewayUserRepository;
import com.vaultflow.fileservice.service.FileStorageService;
import lombok.RequiredArgsConstructor;
import org.springframework.core.io.InputStreamResource;
import org.springframework.http.*;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.InputStream;
import java.util.*;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/files")
@RequiredArgsConstructor
public class FileController {

    private final FileStorageService fileStorageService;
    private final FileMetadataRepository fileRepository;
    private final FolderRepository folderRepository;
    private final FileShareRepository fileShareRepository;
    private final GatewayUserRepository gatewayUserRepository;

    // ═══════════════════════════════════════════════════
    //                    FILE ENDPOINTS
    // ═══════════════════════════════════════════════════

    @PostMapping("/upload")
    public ResponseEntity<FileInfoResponse> upload(
            @RequestParam("file") MultipartFile file,
            @RequestParam(value = "folderId", required = false) UUID folderId,
            @RequestHeader("X-User-Id") UUID userId) {
        FileInfoResponse response = fileStorageService.upload(file, userId, folderId);
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @PostMapping("/upload/batch")
    public ResponseEntity<List<FileInfoResponse>> uploadBatch(
            @RequestParam("files") List<MultipartFile> files,
            @RequestParam(value = "folderId", required = false) UUID folderId,
            @RequestHeader("X-User-Id") UUID userId) {
        List<FileInfoResponse> responses = files.stream()
                .map(file -> fileStorageService.upload(file, userId, folderId))
                .toList();
        return ResponseEntity.status(HttpStatus.CREATED).body(responses);
    }

    @GetMapping
    public ResponseEntity<List<FileInfoResponse>> listFiles(
            @RequestParam(value = "folderId", required = false) UUID folderId,
            @RequestParam(value = "all", required = false, defaultValue = "false") boolean all,
            @RequestHeader("X-User-Id") UUID userId) {
        if (all) {
            return ResponseEntity.ok(fileStorageService.listAllFiles(userId));
        }
        return ResponseEntity.ok(fileStorageService.listFiles(userId, folderId));
    }

    @GetMapping("/{fileId}")
    public ResponseEntity<FileInfoResponse> getFileInfo(
            @PathVariable UUID fileId,
            @RequestHeader("X-User-Id") UUID userId) {
        return ResponseEntity.ok(fileStorageService.getFileInfo(fileId, userId));
    }

    @GetMapping("/{fileId}/download")
    public ResponseEntity<InputStreamResource> download(
            @PathVariable UUID fileId,
            @RequestHeader("X-User-Id") UUID userId) {

        FileMetadata metadata = fileRepository.findById(fileId)
                .orElseThrow(() -> new RuntimeException("File not found"));

        // Block download of infected or pending scan files
        if (metadata.getScanStatus() != ScanStatus.CLEAN) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
        }

        // Allow download if owner or shared with user
        if (!metadata.getOwnerId().equals(userId)) {
            boolean hasAccess = fileShareRepository.findByFileId(fileId).stream()
                    .anyMatch(s -> s.getSharedWithId().equals(userId));
            if (!hasAccess) {
                return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
            }
        }

        InputStream stream = fileStorageService.download(fileId, metadata.getOwnerId());

        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(
                        metadata.getContentType() != null ? metadata.getContentType() : "application/octet-stream"))
                .header(HttpHeaders.CONTENT_DISPOSITION,
                        "attachment; filename=\"" + metadata.getOriginalName() + "\"")
                .body(new InputStreamResource(stream));
    }

    @DeleteMapping("/{fileId}")
    public ResponseEntity<Void> delete(
            @PathVariable UUID fileId,
            @RequestHeader("X-User-Id") UUID userId) {
        fileStorageService.softDelete(fileId, userId);
        return ResponseEntity.noContent().build();
    }

    @PutMapping("/{fileId}/move")
    public ResponseEntity<FileInfoResponse> moveFile(
            @PathVariable UUID fileId,
            @RequestParam(value = "folderId", required = false) UUID folderId,
            @RequestHeader("X-User-Id") UUID userId) {
        return ResponseEntity.ok(fileStorageService.moveFile(fileId, userId, folderId));
    }

    @GetMapping("/stats")
    public ResponseEntity<?> stats(@RequestHeader("X-User-Id") UUID userId) {
        long count = fileRepository.countByOwnerId(userId);
        long totalSize = fileRepository.totalSizeByOwnerId(userId);
        return ResponseEntity.ok(Map.of(
                "totalFiles", count,
                "totalBytes", totalSize
        ));
    }

    // ═══════════════════════════════════════════════════
    //                   TRASH ENDPOINTS
    // ═══════════════════════════════════════════════════

    @GetMapping("/trash")
    public ResponseEntity<List<FileInfoResponse>> listTrash(
            @RequestHeader("X-User-Id") UUID userId) {
        return ResponseEntity.ok(fileStorageService.listTrash(userId));
    }

    @PostMapping("/trash/{fileId}/restore")
    public ResponseEntity<Void> restore(
            @PathVariable UUID fileId,
            @RequestHeader("X-User-Id") UUID userId) {
        fileStorageService.restore(fileId, userId);
        return ResponseEntity.ok().build();
    }

    @DeleteMapping("/trash/{fileId}")
    public ResponseEntity<Void> permanentDelete(
            @PathVariable UUID fileId,
            @RequestHeader("X-User-Id") UUID userId) {
        fileStorageService.permanentDelete(fileId, userId);
        return ResponseEntity.noContent().build();
    }

    // ═══════════════════════════════════════════════════
    //                  FOLDER ENDPOINTS
    // ═══════════════════════════════════════════════════

    @PostMapping("/folders")
    public ResponseEntity<FolderResponse> createFolder(
            @RequestBody CreateFolderRequest request,
            @RequestHeader("X-User-Id") UUID userId) {
        Folder folder = Folder.builder()
                .name(request.getName())
                .parentId(request.getParentId() != null ? UUID.fromString(request.getParentId()) : null)
                .ownerId(userId)
                .build();
        folder = folderRepository.save(folder);
        return ResponseEntity.status(HttpStatus.CREATED).body(toFolderResponse(folder));
    }

    @GetMapping("/folders")
    public ResponseEntity<List<FolderResponse>> listFolders(
            @RequestParam(value = "parentId", required = false) UUID parentId,
            @RequestHeader("X-User-Id") UUID userId) {
        List<Folder> folders;
        if (parentId != null) {
            folders = folderRepository.findByOwnerIdAndParentIdOrderByNameAsc(userId, parentId);
        } else {
            folders = folderRepository.findByOwnerIdAndParentIdIsNullOrderByNameAsc(userId);
        }
        return ResponseEntity.ok(folders.stream().map(this::toFolderResponse).toList());
    }

    @GetMapping("/folders/{folderId}")
    public ResponseEntity<FolderResponse> getFolder(
            @PathVariable UUID folderId,
            @RequestHeader("X-User-Id") UUID userId) {
        Folder folder = folderRepository.findById(folderId)
                .orElseThrow(() -> new RuntimeException("Folder not found"));
        if (!folder.getOwnerId().equals(userId)) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
        }
        return ResponseEntity.ok(toFolderResponse(folder));
    }

    @PutMapping("/folders/{folderId}")
    public ResponseEntity<FolderResponse> renameFolder(
            @PathVariable UUID folderId,
            @RequestBody CreateFolderRequest request,
            @RequestHeader("X-User-Id") UUID userId) {
        Folder folder = folderRepository.findById(folderId)
                .orElseThrow(() -> new RuntimeException("Folder not found"));
        if (!folder.getOwnerId().equals(userId)) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
        }
        folder.setName(request.getName());
        folderRepository.save(folder);
        return ResponseEntity.ok(toFolderResponse(folder));
    }

    @DeleteMapping("/folders/{folderId}")
    public ResponseEntity<Void> deleteFolder(
            @PathVariable UUID folderId,
            @RequestHeader("X-User-Id") UUID userId) {
        Folder folder = folderRepository.findById(folderId)
                .orElseThrow(() -> new RuntimeException("Folder not found"));
        if (!folder.getOwnerId().equals(userId)) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
        }
        // Soft-delete all files in this folder
        var files = fileRepository.findByOwnerIdAndDeletedFalseAndFolderIdOrderByCreatedAtDesc(userId, folderId);
        for (var file : files) {
            fileStorageService.softDelete(file.getId(), userId);
        }
        folderRepository.delete(folder);
        return ResponseEntity.noContent().build();
    }

    // ═══════════════════════════════════════════════════
    //                QUARANTINE ENDPOINTS (ROOT only)
    // ═══════════════════════════════════════════════════

    @GetMapping("/quarantine")
    public ResponseEntity<List<FileInfoResponse>> listQuarantine(
            @RequestHeader(value = "X-User-Role", defaultValue = "") String role) {
        if (!isRoot(role)) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
        }
        var files = fileRepository.findByScanStatusOrderByDeletedAtDesc(
                com.vaultflow.fileservice.model.ScanStatus.INFECTED);

        // Resolve owner usernames
        var ownerIds = files.stream().map(FileMetadata::getOwnerId).distinct().collect(Collectors.toList());
        var userMap = gatewayUserRepository.findAllByIdIn(ownerIds).stream()
                .collect(Collectors.toMap(u -> u.getId(), u -> u.getUsername()));

        var responses = files.stream().map(f -> FileInfoResponse.builder()
                .id(f.getId())
                .originalName(f.getOriginalName())
                .contentType(f.getContentType())
                .sizeBytes(f.getSizeBytes())
                .scanStatus(f.getScanStatus())
                .bucket(f.getBucket())
                .createdAt(f.getCreatedAt())
                .deletedAt(f.getDeletedAt())
                .threatDetail(f.getThreatDetail())
                .ownerId(f.getOwnerId())
                .ownerUsername(userMap.getOrDefault(f.getOwnerId(), "Desconocido"))
                .build()).toList();
        return ResponseEntity.ok(responses);
    }

    @GetMapping("/quarantine/{fileId}/download")
    public ResponseEntity<InputStreamResource> downloadQuarantine(
            @PathVariable UUID fileId,
            @RequestHeader(value = "X-User-Role", defaultValue = "") String role) {
        if (!isRoot(role)) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
        }
        FileMetadata metadata = fileRepository.findById(fileId)
                .orElseThrow(() -> new RuntimeException("File not found"));

        try {
            InputStream stream = fileStorageService.downloadQuarantine(fileId);
            return ResponseEntity.ok()
                    .contentType(MediaType.APPLICATION_OCTET_STREAM)
                    .header(HttpHeaders.CONTENT_DISPOSITION,
                            "attachment; filename=\"" + metadata.getStoredName() + "\"")
                    .body(new InputStreamResource(stream));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).build();
        }
    }

    @DeleteMapping("/quarantine/{fileId}")
    public ResponseEntity<Void> deleteQuarantine(
            @PathVariable UUID fileId,
            @RequestHeader(value = "X-User-Role", defaultValue = "") String role) {
        if (!isRoot(role)) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
        }
        FileMetadata metadata = fileRepository.findById(fileId)
                .orElseThrow(() -> new RuntimeException("File not found"));
        try {
            fileStorageService.permanentDeleteBySystem(metadata);
        } catch (Exception e) {
            // Already deleted from storage, just remove the record
            fileRepository.delete(metadata);
        }
        return ResponseEntity.noContent().build();
    }

    private boolean isRoot(String role) {
        return "ROLE_ROOT".equals(role) || "ROOT".equals(role);
    }

    // ═══════════════════════════════════════════════════
    //                  SHARE ENDPOINTS
    // ═══════════════════════════════════════════════════

    @PostMapping("/{fileId}/share")
    public ResponseEntity<ShareResponse> shareFile(
            @PathVariable UUID fileId,
            @RequestBody ShareRequest request,
            @RequestHeader("X-User-Id") UUID userId,
            @RequestHeader("X-Username") String username) {
        FileMetadata metadata = fileRepository.findById(fileId)
                .orElseThrow(() -> new RuntimeException("File not found"));
        if (!metadata.getOwnerId().equals(userId)) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
        }

        // Block sharing of non-clean files
        if (metadata.getScanStatus() != ScanStatus.CLEAN) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
        }

        FileShare share = FileShare.builder()
                .fileId(fileId)
                .ownerId(userId)
                .sharedWithId(UUID.fromString(request.getUsername())) // frontend sends userId
                .permission(request.getPermission() != null ? request.getPermission() : "VIEW")
                .build();
        share = fileShareRepository.save(share);

        return ResponseEntity.status(HttpStatus.CREATED).body(ShareResponse.builder()
                .id(share.getId())
                .fileId(share.getFileId())
                .fileName(metadata.getOriginalName())
                .permission(share.getPermission())
                .createdAt(share.getCreatedAt())
                .build());
    }

    @GetMapping("/{fileId}/shares")
    public ResponseEntity<List<ShareResponse>> listFileShares(
            @PathVariable UUID fileId,
            @RequestHeader("X-User-Id") UUID userId) {
        var shares = fileShareRepository.findByFileIdAndOwnerId(fileId, userId);
        // Resolve all user IDs in one query
        var userIds = shares.stream().map(FileShare::getSharedWithId).distinct().collect(Collectors.toList());
        var userMap = gatewayUserRepository.findAllByIdIn(userIds).stream()
                .collect(Collectors.toMap(u -> u.getId(), u -> u.getUsername()));

        return ResponseEntity.ok(shares.stream().map(s -> {
            var meta = fileRepository.findById(s.getFileId()).orElse(null);
            return ShareResponse.builder()
                    .id(s.getId())
                    .fileId(s.getFileId())
                    .fileName(meta != null ? meta.getOriginalName() : "")
                    .sharedWithUsername(userMap.getOrDefault(s.getSharedWithId(), s.getSharedWithId().toString()))
                    .permission(s.getPermission())
                    .createdAt(s.getCreatedAt())
                    .build();
        }).toList());
    }

    @GetMapping("/shared-with-me")
    public ResponseEntity<List<FileInfoResponse>> sharedWithMe(
            @RequestHeader("X-User-Id") UUID userId) {
        var shares = fileShareRepository.findBySharedWithId(userId);
        var files = shares.stream()
                .map(s -> fileRepository.findById(s.getFileId()).orElse(null))
                .filter(Objects::nonNull)
                .filter(f -> !f.isDeleted())
                .filter(f -> f.getScanStatus() != ScanStatus.INFECTED)
                .toList();

        // Resolve all owner IDs in one query
        var ownerIds = files.stream().map(FileMetadata::getOwnerId).distinct().collect(Collectors.toList());
        var userMap = gatewayUserRepository.findAllByIdIn(ownerIds).stream()
                .collect(Collectors.toMap(u -> u.getId(), u -> u.getUsername()));

        var responses = files.stream()
                .map(f -> FileInfoResponse.builder()
                        .id(f.getId())
                        .originalName(f.getOriginalName())
                        .contentType(f.getContentType())
                        .sizeBytes(f.getSizeBytes())
                        .scanStatus(f.getScanStatus())
                        .bucket(f.getBucket())
                        .createdAt(f.getCreatedAt())
                        .ownerUsername(userMap.getOrDefault(f.getOwnerId(), "Unknown"))
                        .build())
                .toList();
        return ResponseEntity.ok(responses);
    }

    @DeleteMapping("/{fileId}/share/{shareId}")
    public ResponseEntity<Void> revokeShare(
            @PathVariable UUID fileId,
            @PathVariable UUID shareId,
            @RequestHeader("X-User-Id") UUID userId) {
        fileShareRepository.deleteById(shareId);
        return ResponseEntity.noContent().build();
    }

    // ── Helpers ──

    private FolderResponse toFolderResponse(Folder f) {
        return FolderResponse.builder()
                .id(f.getId())
                .name(f.getName())
                .parentId(f.getParentId())
                .createdAt(f.getCreatedAt())
                .build();
    }
}

