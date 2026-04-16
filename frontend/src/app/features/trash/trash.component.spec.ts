import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TrashComponent } from './trash.component';
import { FileInfo } from '../../shared/models';

describe('TrashComponent', () => {
  let component: TrashComponent;
  let fixture: ComponentFixture<TrashComponent>;
  let httpMock: HttpTestingController;

  const mockTrashFiles: FileInfo[] = [
    { id: 'f1', originalName: 'deleted-doc.pdf', contentType: 'application/pdf', sizeBytes: 2048, scanStatus: 'CLEAN', bucket: 'files', deleted: true, deletedAt: '2025-06-10T12:00:00', createdAt: '2025-06-01T10:00:00' },
    { id: 'f2', originalName: 'old-image.png', contentType: 'image/png', sizeBytes: 4096, scanStatus: 'CLEAN', bucket: 'files', deleted: true, deletedAt: '2025-06-11T14:00:00', createdAt: '2025-06-02T10:00:00' },
  ];

  beforeEach(async () => {
    TestBed.resetTestingModule();
    await TestBed.configureTestingModule({
      imports: [TrashComponent],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(TrashComponent);
    component = fixture.componentInstance;
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    // Flush any pending thumbnail download requests from FileThumbnailComponent
    httpMock?.match(req => req.url.includes('/download'));
    httpMock?.verify();
  });

  function flushTrash(files: FileInfo[] = mockTrashFiles) {
    const req = httpMock.expectOne('/api/files/trash');
    expect(req.request.method).toBe('GET');
    req.flush(files);
  }

  it('debería crear el componente', () => {
    fixture.detectChanges();
    flushTrash();
    expect(component).toBeTruthy();
  });

  it('debería cargar archivos de la papelera al iniciar', () => {
    fixture.detectChanges();
    flushTrash();

    expect(component.files().length).toBe(2);
    expect(component.files()[0].originalName).toBe('deleted-doc.pdf');
  });

  it('debería mostrar papelera vacía sin archivos', () => {
    fixture.detectChanges();
    flushTrash([]);

    expect(component.files().length).toBe(0);
  });

  describe('restore', () => {
    it('debería restaurar un archivo y recargar la papelera', () => {
      fixture.detectChanges();
      flushTrash();

      component.restore(mockTrashFiles[0]);

      const restoreReq = httpMock.expectOne('/api/files/trash/f1/restore');
      expect(restoreReq.request.method).toBe('POST');
      restoreReq.flush(null);

      // After restore, loadTrash is called again
      const reloadReq = httpMock.expectOne('/api/files/trash');
      reloadReq.flush([mockTrashFiles[1]]);

      expect(component.files().length).toBe(1);
    });
  });

  describe('confirmPermanentDelete', () => {
    it('debería abrir el modal de confirmación para un archivo', () => {
      fixture.detectChanges();
      flushTrash();

      component.confirmPermanentDelete(mockTrashFiles[0]);

      const modal = component.deleteModal();
      expect(modal).toBeTruthy();
      expect(modal!.title).toBe('Eliminar permanentemente');
      expect(modal!.ids).toEqual(['f1']);
    });
  });

  describe('confirmEmptyTrash', () => {
    it('debería abrir el modal con todos los IDs', () => {
      fixture.detectChanges();
      flushTrash();

      component.confirmEmptyTrash();

      const modal = component.deleteModal();
      expect(modal).toBeTruthy();
      expect(modal!.title).toBe('Vaciar papelera');
      expect(modal!.ids).toEqual(['f1', 'f2']);
    });
  });

  describe('executePermanentDelete', () => {
    it('debería eliminar permanentemente y recargar la papelera', () => {
      fixture.detectChanges();
      flushTrash();

      component.confirmPermanentDelete(mockTrashFiles[0]);
      component.executePermanentDelete();

      const deleteReq = httpMock.expectOne('/api/files/trash/f1');
      expect(deleteReq.request.method).toBe('DELETE');
      deleteReq.flush(null);

      // After delete, loadTrash is called again
      const reloadReq = httpMock.expectOne('/api/files/trash');
      reloadReq.flush([mockTrashFiles[1]]);

      expect(component.deleteModal()).toBeNull();
      expect(component.files().length).toBe(1);
    });

    it('no debería hacer nada si no hay modal', () => {
      fixture.detectChanges();
      flushTrash();

      component.executePermanentDelete();
      // No extra requests should be made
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

  describe('getIcon', () => {
    it('debería devolver icono de imagen para image/*', () => {
      expect(component.getIcon('image/png')).toBe('🖼');
    });

    it('debería devolver icono de PDF', () => {
      expect(component.getIcon('application/pdf')).toBe('📕');
    });

    it('debería devolver icono de video', () => {
      expect(component.getIcon('video/mp4')).toBe('🎬');
    });

    it('debería devolver icono por defecto', () => {
      expect(component.getIcon('')).toBe('📄');
    });
  });

  describe('getIconBg', () => {
    it('debería devolver fondo rosa para imágenes', () => {
      expect(component.getIconBg('image/png')).toContain('pink');
    });

    it('debería devolver fondo por defecto para tipo vacío', () => {
      expect(component.getIconBg('')).toBe('bg-[#111]');
    });
  });
});

