import { Injectable, inject, signal, computed } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { Observable, tap, map, catchError, of } from 'rxjs';
import { AuthRequest, AuthResponse, RegisterRequest } from '../models';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly API = '/api/auth';
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);

  readonly token = signal<string | null>(localStorage.getItem('vf_token'));
  readonly username = signal<string | null>(localStorage.getItem('vf_username'));
  readonly role = signal<string | null>(localStorage.getItem('vf_role'));

  readonly isAuthenticated = computed(() => !!this.token());
  readonly isAdmin = computed(() => this.role() === 'ROOT');
  readonly isRoot = computed(() => this.role() === 'ROOT');


  login(request: AuthRequest): Observable<string | null> {
    return this.http.post<AuthResponse>(`${this.API}/login`, request).pipe(
      tap((res) => {
        this.setSession(res);
        this.router.navigate(['/files']);
      }),
      map(() => null),
      catchError((err) => of(err.error?.error || err.error?.message || 'Credenciales incorrectas')),
    );
  }

  register(request: RegisterRequest): Observable<string | null> {
    return this.http.post<AuthResponse>(`${this.API}/register`, request).pipe(
      tap((res) => {
        this.setSession(res);
        this.router.navigate(['/files']);
      }),
      map(() => null),
      catchError((err) => of(err.error?.error || err.error?.message || 'Error al crear la cuenta')),
    );
  }

  logout(): void {
    localStorage.removeItem('vf_token');
    localStorage.removeItem('vf_username');
    localStorage.removeItem('vf_role');
    this.token.set(null);
    this.username.set(null);
    this.role.set(null);
    this.router.navigate(['/login']);
  }

  private setSession(res: AuthResponse): void {
    localStorage.setItem('vf_token', res.token);
    localStorage.setItem('vf_username', res.username);
    localStorage.setItem('vf_role', res.role);
    this.token.set(res.token);
    this.username.set(res.username);
    this.role.set(res.role);
  }
}
