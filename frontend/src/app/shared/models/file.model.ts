export type ScanStatus = 'PENDING' | 'SCANNING' | 'CLEAN' | 'INFECTED';

export interface FileInfo {
  id: string;
  originalName: string;
  contentType: string;
  sizeBytes: number;
  scanStatus: ScanStatus;
  bucket: string;
  folderId?: string;
  deleted?: boolean;
  deletedAt?: string;
  createdAt: string;
  ownerUsername?: string;
  threatDetail?: string;
  ownerId?: string;
}

export interface FolderInfo {
  id: string;
  name: string;
  parentId?: string;
  createdAt: string;
}

export interface FileShareInfo {
  id: string;
  fileId: string;
  fileName: string;
  sharedWithUsername: string;
  ownerUsername?: string;
  permission: string;
  createdAt: string;
}

export interface UserSearchResult {
  id: string;
  username: string;
  email: string;
}

export interface FileStats {
  totalFiles: number;
  totalBytes: number;
}

export interface StorageReport {
  id: string;
  ownerId: string;
  totalFiles: number;
  totalBytes: number;
  reportPath: string;
  generatedAt: string;
}

