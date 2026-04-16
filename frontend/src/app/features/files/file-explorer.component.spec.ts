import { ComponentFixture, TestBed, fakeAsync, tick } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter, ActivatedRoute } from '@angular/router';
import { signal } from '@angular/core';
import { Subject } from 'rxjs';
import { convertToParamMap, ParamMap } from '@angular/router';
import { FileExplorerComponent } from './file-explorer.component';
import { SSEService } from '../../shared/services/sse.service';
import { SearchService } from '../../shared/services/search.service';
import { FileInfo, FolderInfo } from '../../shared/models';

describe('FileExplorerComponent', () => {
  let component: FileExplorerComponent;
  let fixture: ComponentFixture<FileExplorerComponent>;
  let httpMock: HttpTestingController;
  let sseServiceMock: Partial<SSEService>;
  let searchService: SearchService;
  let paramMapSubject: Subject<ParamMap>;

  const mockFiles: FileInfo[] = [
    { id: 'f1', originalName: 'report.pdf', contentType: 'application/pdf', sizeBytes: 2048, scanStatus: 'CLEAN', bucket: 'files', createdAt: '2025-06-01T10:00:00' },
    { id: 'f2', originalName: 'photo.png', contentType: 'image/png', sizeBytes: 4096, scanStatus: 'PENDING', bucket: 'quarantine', createdAt: '2025-06-02T12:00:00' },
    { id: 'f3', originalName: 'notes.txt', contentType: 'text/plain', sizeBytes: 512, scanStatus: 'CLEAN', bucket: 'files', createdAt: '2025-06-03T08:00:00' },
  ];

  const mockFolders: FolderInfo[] = [
    { id: 'folder-1', name: 'Documents', createdAt: '2025-05-01T10:00:00' },
    { id: 'folder-2', name: 'Photos', createdAt: '2025-05-02T10:00:00' },
  ];

  beforeEach(async () => {
    localStorage.clear();
    paramMapSubject = new Subject<ParamMap>();

    sseServiceMock = {
      connectionStatus: signal<'connected' | 'disconnected' | 'error'>('disconnected'),
      events: signal([]),
      fileEvents: signal([]),
      jobEvents: signal([]),
      latestEvent: signal(null),
    } as any;

    TestBed.resetTestingModule();
    await TestBed.configureTestingModule({
      imports: [FileExplorerComponent],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        { provide: SSEService, useValue: sseServiceMock },
        {
          provide: ActivatedRoute,
          useValue: { paramMap: paramMapSubject.asObservable() },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(FileExplorerComponent);
    component = fixture.componentInstance;
    httpMock = TestBed.inject(HttpTestingController);
    searchService = TestBed.inject(SearchService);
  });

  afterEach(() => {
    // Flush any pending thumbnail download requests from FileThumbnailComponent
    httpMock?.match(req => req.url.includes('/download'));
    httpMock?.verify();
  });

  function initRoot() {
    fixture.detectChanges();
    paramMapSubject.next(convertToParamMap({}));

    const filesReq = httpMock.expectOne('/api/files');
    filesReq.flush(mockFiles);

    const foldersReq = httpMock.expectOne('/api/files/folders');
    foldersReq.flush(mockFolders);
  }

  function initFolder(folderId: string) {
    fixture.detectChanges();
    paramMapSubject.next(convertToParamMap({ folderId }));

    const folderReq = httpMock.expectOne(`/api/files/folders/${folderId}`);
    folderReq.flush({ id: folderId, name: 'Documents', createdAt: '2025-05-01T10:00:00' });

    const filesReq = httpMock.expectOne(r => r.url === '/api/files' && r.params.get('folderId') === folderId);
    filesReq.flush(mockFiles);

    const foldersReq = httpMock.expectOne(r => r.url === '/api/files/folders' && r.params.get('parentId') === folderId);
    foldersReq.flush([]);
  }

  it('debería crear el componente', () => {
    initRoot();
    expect(component).toBeTruthy();
  });

  it('debería cargar archivos y carpetas al iniciar en raíz', () => {
    initRoot();

    expect(component.allFiles().length).toBe(3);
    expect(component.folders().length).toBe(2);
    expect(component.currentFolderId()).toBeNull();
    expect(component.currentFolder()).toBeNull();
  });

  describe('filteredFiles', () => {
    it('debería devolver todos los archivos sin búsqueda', () => {
      initRoot();
      expect(component.filteredFiles().length).toBe(3);
    });

    it('debería filtrar archivos por query de búsqueda', () => {
      initRoot();
      searchService.setQuery('report');
      expect(component.filteredFiles().length).toBe(1);
      expect(component.filteredFiles()[0].originalName).toBe('report.pdf');
    });

    it('debería ordenar por fecha (más reciente) por defecto', () => {
      initRoot();
      const files = component.filteredFiles();
      expect(files[0].originalName).toBe('notes.txt'); // Jun 3
      expect(files[1].originalName).toBe('photo.png'); // Jun 2
      expect(files[2].originalName).toBe('report.pdf'); // Jun 1
    });

    it('debería ordenar por nombre', () => {
      initRoot();
      component.sortBy.set('name');
      const files = component.filteredFiles();
      expect(files[0].originalName).toBe('notes.txt');
      expect(files[1].originalName).toBe('photo.png');
      expect(files[2].originalName).toBe('report.pdf');
    });

    it('debería ordenar por tamaño (mayor primero)', () => {
      initRoot();
      component.sortBy.set('size');
      const files = component.filteredFiles();
      expect(files[0].originalName).toBe('photo.png'); // 4096
      expect(files[1].originalName).toBe('report.pdf'); // 2048
      expect(files[2].originalName).toBe('notes.txt'); // 512
    });
  });

  describe('createFolder', () => {
    it('debería crear carpeta y recargar carpetas', () => {
      initRoot();

      component.newFolderName = 'New Folder';
      component.createFolder();

      const createReq = httpMock.expectOne('/api/files/folders');
      expect(createReq.request.method).toBe('POST');
      expect(createReq.request.body.name).toBe('New Folder');
      createReq.flush({ id: 'new-folder', name: 'New Folder', createdAt: '2025-06-10T00:00:00' });

      const reloadReq = httpMock.expectOne('/api/files/folders');
      reloadReq.flush([...mockFolders, { id: 'new-folder', name: 'New Folder', createdAt: '2025-06-10T00:00:00' }]);

      expect(component.newFolderName).toBe('');
      expect(component.showNewFolder()).toBe(false);
    });

    it('no debería crear carpeta con nombre vacío', () => {
      initRoot();
      component.newFolderName = '   ';
      component.createFolder();
      // No HTTP requests should be made
    });
  });

  describe('toggleSelect', () => {
    it('debería añadir un archivo a la selección', () => {
      initRoot();
      component.toggleSelect('f1');
      expect(component.selectedIds().has('f1')).toBe(true);
    });

    it('debería quitar un archivo de la selección si ya está', () => {
      initRoot();
      component.toggleSelect('f1');
      component.toggleSelect('f1');
      expect(component.selectedIds().has('f1')).toBe(false);
    });

    it('debería soportar selección múltiple', () => {
      initRoot();
      component.toggleSelect('f1');
      component.toggleSelect('f2');
      expect(component.selectedIds().size).toBe(2);
    });
  });

  describe('clearSelection', () => {
    it('debería limpiar toda la selección', () => {
      initRoot();
      component.toggleSelect('f1');
      component.toggleSelect('f2');
      component.clearSelection();
      expect(component.selectedIds().size).toBe(0);
    });
  });

  describe('confirmTrashFile', () => {
    it('debería abrir el modal de confirmación para un archivo', () => {
      initRoot();
      component.confirmTrashFile(mockFiles[0]);

      const modal = component.deleteModal();
      expect(modal).toBeTruthy();
      expect(modal!.title).toBe('Mover a papelera');
      expect(modal!.ids).toEqual(['f1']);
      expect(modal!.type).toBe('file');
    });
  });

  describe('confirmBulkTrash', () => {
    it('debería abrir el modal con todos los IDs seleccionados', () => {
      initRoot();
      component.toggleSelect('f1');
      component.toggleSelect('f2');
      component.confirmBulkTrash();

      const modal = component.deleteModal();
      expect(modal).toBeTruthy();
      expect(modal!.ids.length).toBe(2);
      expect(modal!.type).toBe('file');
    });
  });

  describe('confirmDeleteFolder', () => {
    it('debería abrir el modal para eliminar carpeta', () => {
      initRoot();
      component.confirmDeleteFolder(mockFolders[0]);

      const modal = component.deleteModal();
      expect(modal).toBeTruthy();
      expect(modal!.type).toBe('folder');
      expect(modal!.folderId).toBe('folder-1');
    });
  });

  describe('viewMode', () => {
    it('debería iniciar en modo grid', () => {
      initRoot();
      expect(component.viewMode()).toBe('grid');
    });

    it('debería cambiar a modo lista', () => {
      initRoot();
      component.viewMode.set('list');
      expect(component.viewMode()).toBe('list');
    });
  });

  describe('openShareDialog', () => {
    it('debería establecer el archivo para compartir', () => {
      initRoot();
      component.openShareDialog(mockFiles[0]);
      expect(component.shareFile()!.id).toBe('f1');
    });
  });

  describe('openShareForSelected', () => {
    it('debería compartir el archivo seleccionado', () => {
      initRoot();
      component.toggleSelect('f1');
      component.openShareForSelected();
      expect(component.shareFile()!.id).toBe('f1');
    });
  });

  describe('closeDetail', () => {
    it('debería cerrar el panel de detalle', () => {
      initRoot();
      component.detailFile.set(mockFiles[0]);
      component.closeDetail();
      expect(component.detailFile()).toBeNull();
    });
  });

  describe('startRenameFolder', () => {
    it('debería establecer la carpeta a renombrar', () => {
      initRoot();
      component.startRenameFolder(mockFolders[0]);
      expect(component.renamingFolder()!.id).toBe('folder-1');
      expect(component.renameFolderName).toBe('Documents');
    });
  });

  describe('doRenameFolder', () => {
    it('debería renombrar carpeta y recargar', () => {
      initRoot();
      component.startRenameFolder(mockFolders[0]);
      component.renameFolderName = 'Renamed';
      component.doRenameFolder();

      const req = httpMock.expectOne('/api/files/folders/folder-1');
      expect(req.request.method).toBe('PUT');
      expect(req.request.body).toEqual({ name: 'Renamed' });
      req.flush({ id: 'folder-1', name: 'Renamed', createdAt: '2025-05-01T10:00:00' });

      const reloadReq = httpMock.expectOne('/api/files/folders');
      reloadReq.flush(mockFolders);

      expect(component.renamingFolder()).toBeNull();
    });

    it('no debería renombrar con nombre vacío', () => {
      initRoot();
      component.startRenameFolder(mockFolders[0]);
      component.renameFolderName = '   ';
      component.doRenameFolder();
      // No HTTP request
    });
  });

  describe('onContextMenu', () => {
    it('debería abrir el menú contextual para un archivo', () => {
      initRoot();
      const mockEvent = new MouseEvent('contextmenu', { clientX: 100, clientY: 200 });
      component.onContextMenu(mockEvent, mockFiles[0]);

      const ctx = component.ctxMenu();
      expect(ctx).toBeTruthy();
      expect(ctx!.file.id).toBe('f1');
      expect(ctx!.x).toBe(100);
      expect(ctx!.y).toBe(200);
    });
  });

  describe('onEmptySpaceContextMenu', () => {
    it('debería abrir el menú contextual de espacio vacío', () => {
      initRoot();
      const mockEvent = new MouseEvent('contextmenu', { clientX: 300, clientY: 400 });
      component.onEmptySpaceContextMenu(mockEvent);

      const ctx = component.emptySpaceCtxMenu();
      expect(ctx).toBeTruthy();
      expect(ctx!.x).toBe(300);
      expect(ctx!.y).toBe(400);
    });
  });

  describe('openFolderCtxMenu', () => {
    it('debería abrir el menú contextual para carpeta', () => {
      initRoot();
      const mockEvent = new MouseEvent('contextmenu', { clientX: 150, clientY: 250 });
      component.openFolderCtxMenu(mockEvent, mockFolders[0]);

      const ctx = component.folderCtxMenu();
      expect(ctx).toBeTruthy();
      expect(ctx!.folder.id).toBe('folder-1');
    });
  });

  describe('getFileIcon', () => {
    it('debería devolver icono de imagen para image/*', () => {
      expect(component.getFileIcon('image/png')).toBe('🖼');
    });

    it('debería devolver icono de video', () => {
      expect(component.getFileIcon('video/mp4')).toBe('🎬');
    });

    it('debería devolver icono de audio', () => {
      expect(component.getFileIcon('audio/mpeg')).toBe('🎵');
    });

    it('debería devolver icono de PDF', () => {
      expect(component.getFileIcon('application/pdf')).toBe('📕');
    });

    it('debería devolver icono de zip', () => {
      expect(component.getFileIcon('application/zip')).toBe('📦');
    });

    it('debería devolver icono de texto', () => {
      expect(component.getFileIcon('text/plain')).toBe('📝');
    });

    it('debería devolver icono por defecto', () => {
      expect(component.getFileIcon('')).toBe('📄');
    });
  });

  describe('getFileIconBg', () => {
    it('debería devolver fondo rosa para imágenes', () => {
      expect(component.getFileIconBg('image/png')).toContain('pink');
    });

    it('debería devolver fondo por defecto para string vacío', () => {
      expect(component.getFileIconBg('')).toBe('bg-[#111]');
    });
  });

  describe('formatSize', () => {
    it('debería formatear 0 bytes', () => {
      expect(component.formatSize(0)).toBe('0 B');
    });

    it('debería formatear bytes', () => {
      expect(component.formatSize(500)).toBe('500 B');
    });

    it('debería formatear kilobytes', () => {
      expect(component.formatSize(1024)).toBe('1 KB');
    });

    it('debería formatear megabytes', () => {
      expect(component.formatSize(1048576)).toBe('1 MB');
    });
  });

  describe('previewAspect', () => {
    it('debería devolver aspect-video para video', () => {
      expect(component.previewAspect('video/mp4')).toBe('aspect-video');
    });

    it('debería devolver h-40 para audio', () => {
      expect(component.previewAspect('audio/mpeg')).toBe('h-40');
    });

    it('debería devolver h-[500px] para PDF', () => {
      expect(component.previewAspect('application/pdf')).toBe('h-[500px]');
    });

    it('debería devolver aspect-square por defecto', () => {
      expect(component.previewAspect('image/png')).toBe('aspect-square');
    });

    it('debería devolver aspect-square para tipo vacío', () => {
      expect(component.previewAspect('')).toBe('aspect-square');
    });
  });

  describe('drag and drop', () => {
    it('debería establecer pageDragging en true para archivos externos', () => {
      initRoot();
      const event = new Event('dragover', { cancelable: true }) as any;
      event.preventDefault = vi.fn();
      event.dataTransfer = { types: ['Files'] };
      component.onPageDragOver(event);
      expect(component.pageDragging()).toBe(true);
    });

    it('debería resetear estado de drag al finalizar', () => {
      initRoot();
      component.pageDragging.set(true);
      const event = new Event('drop') as any;
      event.preventDefault = vi.fn();
      event.dataTransfer = null;
      component.onPageDrop(event);
      expect(component.pageDragging()).toBe(false);
    });
  });

  describe('persistencia de preferencias en localStorage', () => {
    it('debería iniciar con viewMode de localStorage', () => {
      localStorage.setItem('vaultflow_viewMode', 'list');
      fixture = TestBed.createComponent(FileExplorerComponent);
      component = fixture.componentInstance;
      expect(component.viewMode()).toBe('list');
    });

    it('debería iniciar con sortBy de localStorage', () => {
      localStorage.setItem('vaultflow_sortBy', 'name');
      fixture = TestBed.createComponent(FileExplorerComponent);
      component = fixture.componentInstance;
      expect(component.sortBy()).toBe('name');
    });

    it('debería usar valores por defecto sin localStorage', () => {
      expect(component.viewMode()).toBe('grid');
      expect(component.sortBy()).toBe('date');
    });
  });

  describe('isActionable', () => {
    it('debería devolver true para archivos CLEAN', () => {
      initRoot();
      expect(component.isActionable({ scanStatus: 'CLEAN' } as any)).toBe(true);
    });

    it('debería devolver false para archivos PENDING', () => {
      initRoot();
      expect(component.isActionable({ scanStatus: 'PENDING' } as any)).toBe(false);
    });

    it('debería devolver false para archivos SCANNING', () => {
      initRoot();
      expect(component.isActionable({ scanStatus: 'SCANNING' } as any)).toBe(false);
    });

    it('debería devolver false para archivos INFECTED', () => {
      initRoot();
      expect(component.isActionable({ scanStatus: 'INFECTED' } as any)).toBe(false);
    });
  });
});

