import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { FileService } from './file.service';

describe('FileService', () => {
  let service: FileService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        FileService,
      ],
    });

    service = TestBed.inject(FileService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock?.verify();
  });

  // ── Files ──

  describe('list', () => {
    it('debería listar archivos sin parámetros', () => {
      service.list().subscribe(files => {
        expect(files.length).toBe(1);
      });

      const req = httpMock.expectOne('/api/files');
      expect(req.request.method).toBe('GET');
      req.flush([{ id: '1', originalName: 'test.pdf' }]);
    });

    it('debería listar archivos por folderId', () => {
      service.list('folder-123').subscribe();

      const req = httpMock.expectOne(r => r.url === '/api/files' && r.params.get('folderId') === 'folder-123');
      expect(req.request.method).toBe('GET');
      req.flush([]);
    });

    it('debería listar todos los archivos con all=true', () => {
      service.list(undefined, true).subscribe();

      const req = httpMock.expectOne(r => r.url === '/api/files' && r.params.get('all') === 'true');
      expect(req.request.method).toBe('GET');
      req.flush([]);
    });
  });

  describe('getInfo', () => {
    it('debería obtener info de un archivo', () => {
      service.getInfo('file-1').subscribe(file => {
        expect(file.originalName).toBe('test.pdf');
      });

      const req = httpMock.expectOne('/api/files/file-1');
      expect(req.request.method).toBe('GET');
      req.flush({ id: 'file-1', originalName: 'test.pdf' });
    });
  });

  describe('delete', () => {
    it('debería enviar DELETE al endpoint correcto', () => {
      service.delete('file-1').subscribe();

      const req = httpMock.expectOne('/api/files/file-1');
      expect(req.request.method).toBe('DELETE');
      req.flush(null);
    });
  });

  describe('moveFile', () => {
    it('debería enviar PUT con folderId como param', () => {
      service.moveFile('file-1', 'folder-2').subscribe();

      const req = httpMock.expectOne(r =>
        r.url === '/api/files/file-1/move' && r.params.get('folderId') === 'folder-2'
      );
      expect(req.request.method).toBe('PUT');
      req.flush({});
    });

    it('debería enviar PUT sin folderId para mover a raíz', () => {
      service.moveFile('file-1', null).subscribe();

      const req = httpMock.expectOne(r => r.url === '/api/files/file-1/move');
      expect(req.request.method).toBe('PUT');
      req.flush({});
    });
  });

  describe('stats', () => {
    it('debería obtener estadísticas', () => {
      service.stats().subscribe(stats => {
        expect(stats.totalFiles).toBe(5);
        expect(stats.totalBytes).toBe(10240);
      });

      const req = httpMock.expectOne('/api/files/stats');
      expect(req.request.method).toBe('GET');
      req.flush({ totalFiles: 5, totalBytes: 10240 });
    });
  });

  // ── Folders ──

  describe('listFolders', () => {
    it('debería listar carpetas sin parentId', () => {
      service.listFolders().subscribe();

      const req = httpMock.expectOne('/api/files/folders');
      expect(req.request.method).toBe('GET');
      req.flush([]);
    });

    it('debería listar carpetas con parentId', () => {
      service.listFolders('parent-1').subscribe();

      const req = httpMock.expectOne(r =>
        r.url === '/api/files/folders' && r.params.get('parentId') === 'parent-1'
      );
      req.flush([]);
    });
  });

  describe('createFolder', () => {
    it('debería crear carpeta con nombre y parentId', () => {
      service.createFolder('Nueva Carpeta', 'parent-1').subscribe();

      const req = httpMock.expectOne('/api/files/folders');
      expect(req.request.method).toBe('POST');
      expect(req.request.body).toEqual({ name: 'Nueva Carpeta', parentId: 'parent-1' });
      req.flush({});
    });

    it('debería crear carpeta en raíz con parentId null', () => {
      service.createFolder('Root Folder').subscribe();

      const req = httpMock.expectOne('/api/files/folders');
      expect(req.request.body).toEqual({ name: 'Root Folder', parentId: null });
      req.flush({});
    });
  });

  describe('renameFolder', () => {
    it('debería renombrar carpeta', () => {
      service.renameFolder('folder-1', 'Nuevo Nombre').subscribe();

      const req = httpMock.expectOne('/api/files/folders/folder-1');
      expect(req.request.method).toBe('PUT');
      expect(req.request.body).toEqual({ name: 'Nuevo Nombre' });
      req.flush({});
    });
  });

  describe('deleteFolder', () => {
    it('debería eliminar carpeta', () => {
      service.deleteFolder('folder-1').subscribe();

      const req = httpMock.expectOne('/api/files/folders/folder-1');
      expect(req.request.method).toBe('DELETE');
      req.flush(null);
    });
  });

  // ── Trash ──

  describe('listTrash', () => {
    it('debería listar archivos en papelera', () => {
      service.listTrash().subscribe(files => {
        expect(files.length).toBe(1);
      });

      const req = httpMock.expectOne('/api/files/trash');
      expect(req.request.method).toBe('GET');
      req.flush([{ id: '1', originalName: 'deleted.pdf' }]);
    });
  });

  describe('restoreFile', () => {
    it('debería restaurar archivo de papelera', () => {
      service.restoreFile('file-1').subscribe();

      const req = httpMock.expectOne('/api/files/trash/file-1/restore');
      expect(req.request.method).toBe('POST');
      req.flush(null);
    });
  });

  describe('permanentDelete', () => {
    it('debería eliminar permanentemente', () => {
      service.permanentDelete('file-1').subscribe();

      const req = httpMock.expectOne('/api/files/trash/file-1');
      expect(req.request.method).toBe('DELETE');
      req.flush(null);
    });
  });

  // ── Sharing ──

  describe('shareFile', () => {
    it('debería compartir archivo con usuario y permiso', () => {
      service.shareFile('file-1', 'user-2', 'DOWNLOAD').subscribe();

      const req = httpMock.expectOne('/api/files/file-1/share');
      expect(req.request.method).toBe('POST');
      expect(req.request.body).toEqual({ username: 'user-2', permission: 'DOWNLOAD' });
      req.flush({});
    });
  });

  describe('listFileShares', () => {
    it('debería listar comparticiones de un archivo', () => {
      service.listFileShares('file-1').subscribe();

      const req = httpMock.expectOne('/api/files/file-1/shares');
      expect(req.request.method).toBe('GET');
      req.flush([]);
    });
  });

  describe('listSharedWithMe', () => {
    it('debería listar archivos compartidos conmigo', () => {
      service.listSharedWithMe().subscribe();

      const req = httpMock.expectOne('/api/files/shared-with-me');
      expect(req.request.method).toBe('GET');
      req.flush([]);
    });
  });

  describe('revokeShare', () => {
    it('debería revocar compartición', () => {
      service.revokeShare('file-1', 'share-1').subscribe();

      const req = httpMock.expectOne('/api/files/file-1/share/share-1');
      expect(req.request.method).toBe('DELETE');
      req.flush(null);
    });
  });

  // ── User search ──

  describe('searchUsers', () => {
    it('debería buscar usuarios por query', () => {
      service.searchUsers('admin').subscribe(users => {
        expect(users.length).toBe(1);
      });

      const req = httpMock.expectOne(r =>
        r.url === '/api/users/search' && r.params.get('q') === 'admin'
      );
      expect(req.request.method).toBe('GET');
      req.flush([{ id: '1', username: 'admin', email: 'admin@test.com' }]);
    });
  });
});

