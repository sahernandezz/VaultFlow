import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { BatchService } from './batch.service';

describe('BatchService', () => {
  let service: BatchService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        BatchService,
      ],
    });

    service = TestBed.inject(BatchService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock?.verify();
  });

  describe('runCleanup', () => {
    it('debería ejecutar trabajo de limpieza', () => {
      service.runCleanup().subscribe();

      const req = httpMock.expectOne('/api/batch/jobs/cleanup');
      expect(req.request.method).toBe('POST');
      req.flush({});
    });
  });

  describe('runStorageReport', () => {
    it('debería ejecutar reporte de almacenamiento', () => {
      service.runStorageReport().subscribe();

      const req = httpMock.expectOne('/api/batch/jobs/storage-report');
      expect(req.request.method).toBe('POST');
      req.flush({});
    });
  });

  describe('listReports', () => {
    it('debería listar reportes', () => {
      service.listReports().subscribe(reports => {
        expect(reports.length).toBe(1);
      });

      const req = httpMock.expectOne('/api/batch/reports');
      expect(req.request.method).toBe('GET');
      req.flush([{ id: '1', totalFiles: 10 }]);
    });
  });

  describe('downloadReport', () => {
    it('debería descargar reporte como blob', () => {
      service.downloadReport('report-1').subscribe(blob => {
        expect(blob).toBeTruthy();
      });

      const req = httpMock.expectOne('/api/batch/reports/report-1/download');
      expect(req.request.method).toBe('GET');
      expect(req.request.responseType).toBe('blob');
      req.flush(new Blob(['PDF content']));
    });
  });
});

