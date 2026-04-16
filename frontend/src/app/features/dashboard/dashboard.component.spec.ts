import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { signal } from '@angular/core';
import { DashboardComponent } from './dashboard.component';
import { SSEService } from '../../shared/services/sse.service';

describe('DashboardComponent', () => {
  let component: DashboardComponent;
  let fixture: ComponentFixture<DashboardComponent>;
  let httpMock: HttpTestingController;
  let sseServiceMock: Partial<SSEService>;

  beforeEach(async () => {
    sseServiceMock = {
      connectionStatus: signal<'connected' | 'disconnected' | 'error'>('disconnected'),
      events: signal([]),
      fileEvents: signal([]),
      jobEvents: signal([]),
      latestEvent: signal(null),
    } as any;

    TestBed.resetTestingModule();
    await TestBed.configureTestingModule({
      imports: [DashboardComponent],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        { provide: SSEService, useValue: sseServiceMock },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(DashboardComponent);
    component = fixture.componentInstance;
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    // Flush any pending thumbnail download requests from FileThumbnailComponent
    httpMock?.match(req => req.url.includes('/download'));
    httpMock?.verify();
  });

  function flushInitRequests() {
    const statsReq = httpMock.expectOne('/api/files/stats');
    statsReq.flush({ totalFiles: 10, totalBytes: 51200 });

    const filesReq = httpMock.expectOne(r => r.url === '/api/files' && r.params.get('all') === 'true');
    filesReq.flush([
      { id: '1', originalName: 'doc.pdf', contentType: 'application/pdf', sizeBytes: 1024, scanStatus: 'CLEAN', bucket: 'files', createdAt: '2025-06-01T10:00:00' },
      { id: '2', originalName: 'image.png', contentType: 'image/png', sizeBytes: 2048, scanStatus: 'CLEAN', bucket: 'files', createdAt: '2025-06-02T10:00:00' },
      { id: '3', originalName: 'virus.exe', contentType: 'application/octet-stream', sizeBytes: 512, scanStatus: 'INFECTED', bucket: 'quarantine', createdAt: '2025-06-03T10:00:00' },
    ]);
  }

  it('debería crear el componente', () => {
    fixture.detectChanges();
    flushInitRequests();
    expect(component).toBeTruthy();
  });

  it('debería cargar estadísticas al iniciar', () => {
    fixture.detectChanges();
    flushInitRequests();

    expect(component.stats().totalFiles).toBe(10);
    expect(component.stats().totalBytes).toBe(51200);
  });

  it('debería cargar archivos al iniciar', () => {
    fixture.detectChanges();
    flushInitRequests();

    expect(component.allFiles().length).toBe(3);
  });

  it('debería calcular archivos recientes (máximo 6, ordenados por fecha)', () => {
    fixture.detectChanges();
    flushInitRequests();

    const recent = component.recentFiles();
    expect(recent.length).toBe(3);
    expect(recent[0].originalName).toBe('virus.exe'); // most recent
  });

  describe('storageBreakdown', () => {
    it('debería agrupar archivos por tipo de contenido', () => {
      fixture.detectChanges();
      flushInitRequests();

      const breakdown = component.storageBreakdown();
      expect(breakdown.length).toBeGreaterThan(0);

      const imageGroup = breakdown.find(g => g.label === 'Image');
      expect(imageGroup).toBeTruthy();
      expect(imageGroup!.bytes).toBe(2048);
    });

    it('debería devolver vacío sin archivos', () => {
      fixture.detectChanges();

      const statsReq = httpMock.expectOne('/api/files/stats');
      statsReq.flush({ totalFiles: 0, totalBytes: 0 });

      const filesReq = httpMock.expectOne(r => r.url === '/api/files' && r.params.get('all') === 'true');
      filesReq.flush([]);

      expect(component.storageBreakdown()).toEqual([]);
    });
  });

  describe('formatSize', () => {
    it('debería formatear 0 bytes', () => {
      expect(component.formatSize(0)).toBe('0 B');
    });

    it('debería formatear kilobytes', () => {
      expect(component.formatSize(1024)).toBe('1 KB');
    });

    it('debería formatear megabytes', () => {
      expect(component.formatSize(1048576)).toBe('1 MB');
    });
  });

  describe('getFileIcon', () => {
    it('debería devolver icono de imagen para image/*', () => {
      expect(component.getFileIcon('image/png')).toBe('🖼');
    });

    it('debería devolver icono de video para video/*', () => {
      expect(component.getFileIcon('video/mp4')).toBe('🎬');
    });

    it('debería devolver icono de audio para audio/*', () => {
      expect(component.getFileIcon('audio/mp3')).toBe('🎵');
    });

    it('debería devolver icono de PDF', () => {
      expect(component.getFileIcon('application/pdf')).toBe('📕');
    });

    it('debería devolver icono por defecto', () => {
      expect(component.getFileIcon('application/octet-stream')).toBe('📄');
    });

    it('debería devolver icono por defecto para string vacío', () => {
      expect(component.getFileIcon('')).toBe('📄');
    });
  });

  describe('getFileIconBg', () => {
    it('debería devolver fondo rosa para imágenes', () => {
      expect(component.getFileIconBg('image/png')).toContain('pink');
    });

    it('debería devolver fondo por defecto para tipo desconocido', () => {
      expect(component.getFileIconBg('')).toBe('bg-[#111]');
    });
  });
});

