import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface AdminUser {
  id: string;
  username: string;
  email: string;
  role: string;
  enabled: boolean;
  createdAt: string;
}

@Injectable({ providedIn: 'root' })
export class AdminService {
  private readonly API = '/api/admin';
  private readonly http = inject(HttpClient);

  listUsers(): Observable<AdminUser[]> {
    return this.http.get<AdminUser[]>(`${this.API}/users`);
  }

  changeRole(userId: string, role: string): Observable<any> {
    return this.http.put(`${this.API}/users/${userId}/role`, { role });
  }

  setEnabled(userId: string, enabled: boolean): Observable<any> {
    return this.http.put(`${this.API}/users/${userId}/enabled`, { enabled });
  }
}

