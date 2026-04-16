import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { JobStatus, StorageReport } from '../../shared/models';

@Injectable({ providedIn: 'root' })
export class BatchService {
  private readonly API = '/api/batch';
  private readonly http = inject(HttpClient);


  runStorageReport(): Observable<JobStatus> {
    return this.http.post<JobStatus>(`${this.API}/jobs/storage-report`, {});
  }

  listReports(): Observable<StorageReport[]> {
    return this.http.get<StorageReport[]>(`${this.API}/reports`);
  }

  downloadReport(reportId: string): Observable<Blob> {
    return this.http.get(`${this.API}/reports/${reportId}/download`, {
      responseType: 'blob',
    });
  }
}

