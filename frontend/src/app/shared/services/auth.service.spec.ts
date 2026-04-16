import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Router } from '@angular/router';
import { AuthService } from './auth.service';
import { vi } from 'vitest';

describe('AuthService', () => {
  let service: AuthService;
  let httpMock: HttpTestingController;
  let routerSpy: { navigate: ReturnType<typeof vi.fn> };

  beforeEach(() => {
    routerSpy = { navigate: vi.fn() };
    localStorage.clear();

    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        AuthService,
        { provide: Router, useValue: routerSpy },
      ],
    });

    service = TestBed.inject(AuthService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock?.verify();
    localStorage.clear();
  });

  describe('login', () => {
    it('debería guardar token y navegar a /files tras login exitoso', () => {
      const mockResponse = {
        token: 'jwt-token',
        username: 'admin',
        role: 'ADMIN',
        expiresIn: 86400000,
      };

      service.login({ username: 'admin', password: 'password' });

      const req = httpMock.expectOne('/api/auth/login');
      expect(req.request.method).toBe('POST');
      expect(req.request.body).toEqual({ username: 'admin', password: 'password' });
      req.flush(mockResponse);

      expect(service.token()).toBe('jwt-token');
      expect(service.username()).toBe('admin');
      expect(service.role()).toBe('ADMIN');
      expect(localStorage.getItem('vf_token')).toBe('jwt-token');
      expect(routerSpy.navigate).toHaveBeenCalledWith(['/files']);
    });

    it('no debería establecer sesión si el login falla', () => {
      service.login({ username: 'admin', password: 'wrong' });

      const req = httpMock.expectOne('/api/auth/login');
      req.error(new ProgressEvent('error'), { status: 401 });

      expect(service.token()).toBeNull();
      expect(routerSpy.navigate).not.toHaveBeenCalled();
    });
  });

  describe('register', () => {
    it('debería guardar token y navegar a /files tras registro exitoso', () => {
      const mockResponse = {
        token: 'jwt-token',
        username: 'newuser',
        role: 'USER',
        expiresIn: 86400000,
      };

      service.register({ username: 'newuser', email: 'new@test.com', password: 'password123' });

      const req = httpMock.expectOne('/api/auth/register');
      expect(req.request.method).toBe('POST');
      req.flush(mockResponse);

      expect(service.token()).toBe('jwt-token');
      expect(service.username()).toBe('newuser');
      expect(service.role()).toBe('USER');
      expect(routerSpy.navigate).toHaveBeenCalledWith(['/files']);
    });
  });

  describe('logout', () => {
    it('debería limpiar localStorage y señales, y navegar a /login', () => {
      localStorage.setItem('vf_token', 'jwt-token');
      localStorage.setItem('vf_username', 'admin');
      localStorage.setItem('vf_role', 'ADMIN');
      service['token'].set('jwt-token');
      service['username'].set('admin');
      service['role'].set('ADMIN');

      service.logout();

      expect(service.token()).toBeNull();
      expect(service.username()).toBeNull();
      expect(service.role()).toBeNull();
      expect(localStorage.getItem('vf_token')).toBeNull();
      expect(routerSpy.navigate).toHaveBeenCalledWith(['/login']);
    });
  });

  describe('computed signals', () => {
    it('isAuthenticated debería devolver true cuando existe token', () => {
      service['token'].set('jwt-token');
      expect(service.isAuthenticated()).toBe(true);
    });

    it('isAuthenticated debería devolver false sin token', () => {
      service['token'].set(null);
      expect(service.isAuthenticated()).toBe(false);
    });

    it('isAdmin debería devolver true para role ADMIN', () => {
      service['role'].set('ADMIN');
      expect(service.isAdmin()).toBe(true);
    });

    it('isAdmin debería devolver false para role USER', () => {
      service['role'].set('USER');
      expect(service.isAdmin()).toBe(false);
    });
  });
});

