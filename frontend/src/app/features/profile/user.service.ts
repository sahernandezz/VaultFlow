import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { UserProfile } from '../../shared/models';

@Injectable({ providedIn: 'root' })
export class UserService {
  private readonly API = '/api/users';
  private readonly http = inject(HttpClient);

  getMyProfile(): Observable<UserProfile> {
    return this.http.get<UserProfile>(`${this.API}/me`);
  }

  updateEmail(email: string): Observable<UserProfile> {
    return this.http.put<UserProfile>(`${this.API}/me`, { email });
  }

  changePassword(currentPassword: string, newPassword: string): Observable<{ message: string }> {
    return this.http.put<{ message: string }>(`${this.API}/me/password`, {
      currentPassword,
      newPassword,
    });
  }

  getPublicProfile(username: string): Observable<UserProfile> {
    return this.http.get<UserProfile>(`${this.API}/${username}`);
  }
}

