-- ════════════════════════════════════════════════════════════
--  VaultFlow — Initial Database Schema
-- ════════════════════════════════════════════════════════════

-- Schemas
CREATE SCHEMA IF NOT EXISTS file_service;
CREATE SCHEMA IF NOT EXISTS batch_service;
CREATE SCHEMA IF NOT EXISTS gateway;

-- ──────────────── GATEWAY ────────────────

CREATE TABLE gateway.users (
    id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    username      VARCHAR(100) UNIQUE NOT NULL,
    email         VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    role          VARCHAR(20)  NOT NULL DEFAULT 'USER',
    enabled       BOOLEAN      NOT NULL DEFAULT TRUE,
    created_at    TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at    TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);


INSERT INTO gateway.users (username, email, password_hash, role)
VALUES ('root', 'root@vaultflow.io',
        '$2b$12$WuousL0KS6Jq0PbVp3QwwOYof4Fe/iOqk5Tf9w2wfAGgapBtPkujK',
        'ROOT');

-- ──────────────── FILE SERVICE ────────────────

CREATE TABLE file_service.folders (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name        VARCHAR(255)  NOT NULL,
    parent_id   UUID          REFERENCES file_service.folders(id) ON DELETE CASCADE,
    owner_id    UUID          NOT NULL,
    created_at  TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at  TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_folders_owner    ON file_service.folders(owner_id);
CREATE INDEX idx_folders_parent   ON file_service.folders(parent_id);

CREATE TABLE file_service.files (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    original_name   VARCHAR(500)  NOT NULL,
    stored_name     VARCHAR(500)  NOT NULL,
    content_type    VARCHAR(255),
    size_bytes      BIGINT        NOT NULL,
    bucket          VARCHAR(100)  NOT NULL DEFAULT 'quarantine',
    scan_status     VARCHAR(20)   NOT NULL DEFAULT 'PENDING',
    owner_id        UUID          NOT NULL,
    checksum_sha256 VARCHAR(64),
    folder_id       UUID          REFERENCES file_service.folders(id) ON DELETE SET NULL,
    deleted         BOOLEAN       NOT NULL DEFAULT FALSE,
    deleted_at      TIMESTAMP WITH TIME ZONE,
    threat_detail   VARCHAR(500),
    created_at      TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at      TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_files_owner       ON file_service.files(owner_id);
CREATE INDEX idx_files_scan_status ON file_service.files(scan_status);
CREATE INDEX idx_files_bucket      ON file_service.files(bucket);
CREATE INDEX idx_files_created_at  ON file_service.files(created_at);
CREATE INDEX idx_files_folder      ON file_service.files(folder_id);
CREATE INDEX idx_files_deleted     ON file_service.files(deleted);

CREATE TABLE file_service.file_shares (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    file_id         UUID          NOT NULL REFERENCES file_service.files(id) ON DELETE CASCADE,
    owner_id        UUID          NOT NULL,
    shared_with_id  UUID          NOT NULL,
    permission      VARCHAR(20)   NOT NULL DEFAULT 'VIEW',
    created_at      TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_shares_file       ON file_service.file_shares(file_id);
CREATE INDEX idx_shares_shared_with ON file_service.file_shares(shared_with_id);

-- ──────────────── BATCH SERVICE ────────────────

CREATE TABLE batch_service.storage_reports (
    id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    owner_id     UUID,
    total_files  INTEGER,
    total_bytes  BIGINT,
    report_path  VARCHAR(500),
    generated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

