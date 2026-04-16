import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { FileInfo } from '../../shared/models';

@Injectable({ providedIn: 'root' })
export class QuarantineService {
  private readonly API = '/api/files/quarantine';
  private readonly http = inject(HttpClient);

  list(): Observable<FileInfo[]> {
    return this.http.get<FileInfo[]>(this.API);
  }

  download(fileId: string): Observable<Blob> {
    return this.http.get(`${this.API}/${fileId}/download`, { responseType: 'blob' });
  }

  delete(fileId: string): Observable<void> {
    return this.http.delete<void>(`${this.API}/${fileId}`);
  }
}

