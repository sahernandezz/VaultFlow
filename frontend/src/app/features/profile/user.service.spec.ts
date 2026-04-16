import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { UserService } from './user.service';

describe('UserService', () => {
  let service: UserService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        UserService,
      ],
    });

    service = TestBed.inject(UserService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock?.verify();
  });

  describe('getMyProfile', () => {
    it('debería obtener el perfil del usuario autenticado', () => {
      const mockProfile = {
        id: 'user-1',
        username: 'admin',
        email: 'admin@test.com',
        role: 'ADMIN',
        createdAt: '2025-01-01T00:00:00',
      };

      service.getMyProfile().subscribe(profile => {
        expect(profile.username).toBe('admin');
        expect(profile.email).toBe('admin@test.com');
        expect(profile.role).toBe('ADMIN');
      });

      const req = httpMock.expectOne('/api/users/me');
      expect(req.request.method).toBe('GET');
      req.flush(mockProfile);
    });
  });

  describe('updateEmail', () => {
    it('debería enviar PUT con el nuevo email', () => {
      service.updateEmail('new@test.com').subscribe(profile => {
        expect(profile.email).toBe('new@test.com');
      });

      const req = httpMock.expectOne('/api/users/me');
      expect(req.request.method).toBe('PUT');
      expect(req.request.body).toEqual({ email: 'new@test.com' });
      req.flush({ id: 'user-1', username: 'admin', email: 'new@test.com', role: 'ADMIN', createdAt: '2025-01-01' });
    });
  });

  describe('changePassword', () => {
    it('debería enviar PUT con las contraseñas', () => {
      service.changePassword('oldPass', 'newPass').subscribe(result => {
        expect(result.message).toBe('Password updated');
      });

      const req = httpMock.expectOne('/api/users/me/password');
      expect(req.request.method).toBe('PUT');
      expect(req.request.body).toEqual({
        currentPassword: 'oldPass',
        newPassword: 'newPass',
      });
      req.flush({ message: 'Password updated' });
    });
  });

  describe('getPublicProfile', () => {
    it('debería obtener el perfil público por username', () => {
      service.getPublicProfile('johndoe').subscribe(profile => {
        expect(profile.username).toBe('johndoe');
      });

      const req = httpMock.expectOne('/api/users/johndoe');
      expect(req.request.method).toBe('GET');
      req.flush({ id: 'user-2', username: 'johndoe', email: 'john@test.com', role: 'USER', createdAt: '2025-06-01' });
    });
  });
});

