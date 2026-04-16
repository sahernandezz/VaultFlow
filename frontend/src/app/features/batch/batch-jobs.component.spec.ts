import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { signal } from '@angular/core';
import { BatchJobsComponent } from './batch-jobs.component';
import { SSEService } from '../../shared/services/sse.service';

describe('BatchJobsComponent', () => {
  let component: BatchJobsComponent;
  let fixture: ComponentFixture<BatchJobsComponent>;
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
      imports: [BatchJobsComponent],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: SSEService, useValue: sseServiceMock },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(BatchJobsComponent);
    component = fixture.componentInstance;
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock?.verify();
  });

  function flushReports(reports: any[] = []) {
    const req = httpMock.expectOne('/api/batch/reports');
    expect(req.request.method).toBe('GET');
    req.flush(reports);
  }

  it('debería crear el componente', () => {
    fixture.detectChanges();
    flushReports();
    expect(component).toBeTruthy();
  });

  it('debería cargar reportes al iniciar', () => {
    fixture.detectChanges();
    flushReports([
      { id: 'r1', ownerId: 'u1', totalFiles: 10, totalBytes: 1024, reportPath: '/path', generatedAt: '2025-06-01T10:00:00' },
    ]);

    expect(component.reports().length).toBe(1);
    expect(component.reports()[0].totalFiles).toBe(10);
  });

  describe('runCleanup', () => {
    it('debería ejecutar limpieza y actualizar estado', () => {
      fixture.detectChanges();
      flushReports();

      component.runCleanup();
      expect(component.cleanupRunning()).toBe(true);

      const req = httpMock.expectOne('/api/batch/jobs/cleanup');
      expect(req.request.method).toBe('POST');
      req.flush({ job: 'cleanup', executionId: 'exec-1', status: 'COMPLETED' });

      expect(component.cleanupRunning()).toBe(false);
      expect(component.lastJobStatus()!.job).toBe('cleanup');
      expect(component.lastJobStatus()!.status).toBe('COMPLETED');
    });

    it('debería manejar error en limpieza', () => {
      fixture.detectChanges();
      flushReports();

      component.runCleanup();
      expect(component.cleanupRunning()).toBe(true);

      const req = httpMock.expectOne('/api/batch/jobs/cleanup');
      req.error(new ProgressEvent('error'), { status: 500 });

      expect(component.cleanupRunning()).toBe(false);
    });
  });

  describe('runStorageReport', () => {
    it('debería generar reporte y recargar lista', () => {
      fixture.detectChanges();
      flushReports();

      component.runStorageReport();
      expect(component.reportRunning()).toBe(true);

      const req = httpMock.expectOne('/api/batch/jobs/storage-report');
      expect(req.request.method).toBe('POST');
      req.flush({ job: 'storage-report', executionId: 'exec-2', status: 'COMPLETED' });

      expect(component.reportRunning()).toBe(false);
      expect(component.lastJobStatus()!.job).toBe('storage-report');

      // loadReports is called after success
      const reloadReq = httpMock.expectOne('/api/batch/reports');
      reloadReq.flush([]);
    });

    it('debería manejar error en generación de reporte', () => {
      fixture.detectChanges();
      flushReports();

      component.runStorageReport();
      expect(component.reportRunning()).toBe(true);

      const req = httpMock.expectOne('/api/batch/jobs/storage-report');
      req.error(new ProgressEvent('error'), { status: 500 });

      expect(component.reportRunning()).toBe(false);
    });
  });

  describe('closePreview', () => {
    it('debería limpiar la URL de previsualización', () => {
      component.previewReportUrl.set('blob:http://localhost/test');
      component.closePreview();
      expect(component.previewReportUrl()).toBeNull();
    });

    it('no debería fallar si no hay URL', () => {
      component.closePreview();
      expect(component.previewReportUrl()).toBeNull();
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
});

