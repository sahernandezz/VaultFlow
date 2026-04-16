import { TestBed } from '@angular/core/testing';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { authInterceptor } from './auth.interceptor';

describe('authInterceptor', () => {
  let httpMock: HttpTestingController;
  let httpClient: HttpClient;

  beforeEach(() => {
    localStorage.clear();

    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
      ],
    });

    httpClient = TestBed.inject(HttpClient);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock?.verify();
    localStorage.clear();
  });

  it('debería añadir header Authorization cuando existe token', () => {
    localStorage.setItem('vf_token', 'test-jwt-token');

    httpClient.get('/api/files').subscribe();

    const req = httpMock.expectOne('/api/files');
    expect(req.request.headers.get('Authorization')).toBe('Bearer test-jwt-token');
    req.flush([]);
  });

  it('no debería añadir header Authorization para rutas /api/auth/', () => {
    localStorage.setItem('vf_token', 'test-jwt-token');

    httpClient.post('/api/auth/login', {}).subscribe();

    const req = httpMock.expectOne('/api/auth/login');
    expect(req.request.headers.has('Authorization')).toBe(false);
    req.flush({});
  });

  it('no debería añadir header Authorization sin token', () => {
    httpClient.get('/api/files').subscribe();

    const req = httpMock.expectOne('/api/files');
    expect(req.request.headers.has('Authorization')).toBe(false);
    req.flush([]);
  });
});
