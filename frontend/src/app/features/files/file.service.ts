import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpEvent, HttpRequest } from '@angular/common/http';
import { Observable } from 'rxjs';
import { FileInfo, FileStats, FolderInfo, FileShareInfo, UserSearchResult } from '../../shared/models';

@Injectable({ providedIn: 'root' })
export class FileService {
  private readonly API = '/api/files';
  private readonly http = inject(HttpClient);

  // ── Files ──

  list(folderId?: string, all: boolean = false): Observable<FileInfo[]> {
    const params: any = {};
    if (folderId) params.folderId = folderId;
    if (all) params.all = 'true';
    return this.http.get<FileInfo[]>(this.API, { params });
  }

  getInfo(fileId: string): Observable<FileInfo> {
    return this.http.get<FileInfo>(`${this.API}/${fileId}`);
  }

  upload(file: File, folderId?: string): Observable<HttpEvent<FileInfo>> {
    const formData = new FormData();
    formData.append('file', file);
    if (folderId) formData.append('folderId', folderId);

    const req = new HttpRequest('POST', `${this.API}/upload`, formData, {
      reportProgress: true,
    });

    return this.http.request<FileInfo>(req);
  }

  uploadMultiple(files: File[]): Observable<FileInfo[]> {
    const formData = new FormData();
    files.forEach((f) => formData.append('files', f));
    return this.http.post<FileInfo[]>(`${this.API}/upload/batch`, formData);
  }

  download(fileId: string): Observable<Blob> {
    return this.http.get(`${this.API}/${fileId}/download`, {
      responseType: 'blob',
    });
  }

  delete(fileId: string): Observable<void> {
    return this.http.delete<void>(`${this.API}/${fileId}`);
  }

  moveFile(fileId: string, folderId: string | null): Observable<FileInfo> {
    const params: any = {};
    if (folderId) params.folderId = folderId;
    return this.http.put<FileInfo>(`${this.API}/${fileId}/move`, null, { params });
  }

  stats(): Observable<FileStats> {
    return this.http.get<FileStats>(`${this.API}/stats`);
  }

  // ── Folders ──

  listFolders(parentId?: string): Observable<FolderInfo[]> {
    const params: any = {};
    if (parentId) params.parentId = parentId;
    return this.http.get<FolderInfo[]>(`${this.API}/folders`, { params });
  }

  getFolder(folderId: string): Observable<FolderInfo> {
    return this.http.get<FolderInfo>(`${this.API}/folders/${folderId}`);
  }

  createFolder(name: string, parentId?: string): Observable<FolderInfo> {
    return this.http.post<FolderInfo>(`${this.API}/folders`, { name, parentId: parentId ?? null });
  }

  renameFolder(folderId: string, name: string): Observable<FolderInfo> {
    return this.http.put<FolderInfo>(`${this.API}/folders/${folderId}`, { name });
  }

  deleteFolder(folderId: string): Observable<void> {
    return this.http.delete<void>(`${this.API}/folders/${folderId}`);
  }

  // ── Trash ──

  listTrash(): Observable<FileInfo[]> {
    return this.http.get<FileInfo[]>(`${this.API}/trash`);
  }

  restoreFile(fileId: string): Observable<void> {
    return this.http.post<void>(`${this.API}/trash/${fileId}/restore`, {});
  }

  permanentDelete(fileId: string): Observable<void> {
    return this.http.delete<void>(`${this.API}/trash/${fileId}`);
  }

  // ── Sharing ──

  shareFile(fileId: string, userId: string, permission: string): Observable<FileShareInfo> {
    return this.http.post<FileShareInfo>(`${this.API}/${fileId}/share`, {
      username: userId,
      permission,
    });
  }

  listFileShares(fileId: string): Observable<FileShareInfo[]> {
    return this.http.get<FileShareInfo[]>(`${this.API}/${fileId}/shares`);
  }

  listSharedWithMe(): Observable<FileInfo[]> {
    return this.http.get<FileInfo[]>(`${this.API}/shared-with-me`);
  }

  revokeShare(fileId: string, shareId: string): Observable<void> {
    return this.http.delete<void>(`${this.API}/${fileId}/share/${shareId}`);
  }

  // ── User search ──

  searchUsers(query: string): Observable<UserSearchResult[]> {
    return this.http.get<UserSearchResult[]>('/api/users/search', { params: { q: query } });
  }
}
