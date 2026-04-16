import { Component, OnInit, OnDestroy, inject, signal, effect } from '@angular/core';
import { RouterLink } from '@angular/router';
import { FileService } from '../files/file.service';
import { FilePreviewComponent } from '../files/file-preview.component';
import { ScanBadgeComponent } from '../files/scan-badge.component';
import { FileThumbnailComponent } from '../../shared/components/file-thumbnail.component';
import { FileInfo } from '../../shared/models';
import { SSEService } from '../../shared/services/sse.service';

@Component({
  selector: 'app-shared-files',
  standalone: true,
  imports: [RouterLink, FilePreviewComponent, ScanBadgeComponent, FileThumbnailComponent],
  template: `
    <div class="animate-fade-in">
      <div class="transition-all duration-200" [class]="detailFile() ? 'lg:mr-[400px]' : ''">
        <div class="flex items-center gap-4 mb-6">
          <h1 class="text-2xl font-semibold text-white tracking-tight">Compartidos conmigo</h1>
          <span class="text-[13px] text-[#444] mt-1">{{ files().length }} elementos</span>
        </div>

        @if (files().length === 0) {
          <div class="text-center py-20">
            <div class="w-16 h-16 mx-auto rounded-2xl bg-[#111] flex items-center justify-center mb-5">
              <svg class="w-7 h-7 text-[#333]" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="1.5">
                <path stroke-linecap="round" stroke-linejoin="round" d="M7.217 10.907a2.25 2.25 0 100 2.186m0-2.186c.18.324.283.696.283 1.093s-.103.77-.283 1.093m0-2.186l9.566-5.314m-9.566 7.5l9.566 5.314m0 0a2.25 2.25 0 103.935 2.186 2.25 2.25 0 00-3.935-2.186zm0-12.814a2.25 2.25 0 103.933-2.185 2.25 2.25 0 00-3.933 2.185z"/>
              </svg>
            </div>
            <p class="text-[15px] text-[#555] font-medium">Sin archivos compartidos</p>
            <p class="text-sm text-[#333] mt-1">Los archivos compartidos contigo aparecerán aquí</p>
          </div>
        } @else {
          <div class="dark-card-static overflow-x-auto">
            <table class="w-full">
              <thead>
                <tr class="border-b border-[#1a1a1a]">
                  <th class="text-left px-4 py-3.5 text-[11px] font-semibold text-[#444] uppercase tracking-wider">Nombre</th>
                  <th class="text-left px-4 py-3.5 text-[11px] font-semibold text-[#444] uppercase tracking-wider">Compartido por</th>
                  <th class="text-left px-4 py-3.5 text-[11px] font-semibold text-[#444] uppercase tracking-wider">Tipo</th>
                  <th class="text-left px-4 py-3.5 text-[11px] font-semibold text-[#444] uppercase tracking-wider">Tamaño</th>
                  <th class="text-left px-4 py-3.5 text-[11px] font-semibold text-[#444] uppercase tracking-wider">Fecha</th>
                  <th class="text-right px-4 py-3.5 text-[11px] font-semibold text-[#444] uppercase tracking-wider">Acciones</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-[#111]">
                @for (file of files(); track file.id) {
                  <tr class="hover:bg-[#111] transition-colors duration-150 group cursor-pointer"
                      [class]="detailFile()?.id === file.id ? 'bg-vault-500/5' : ''"
                      (click)="openDetail(file)">
                    <td class="px-4 py-3.5">
                      <div class="flex items-center gap-3">
                        <app-file-thumbnail [fileId]="file.id" [contentType]="file.contentType" size="md" />
                        <span class="text-[13px] font-medium text-white truncate max-w-[200px]">{{ file.originalName }}</span>
                        <app-scan-badge [status]="file.scanStatus" />
                      </div>
                    </td>
                    <td class="px-4 py-3.5">
                      @if (file.ownerUsername) {
                        <a [routerLink]="['/profile', file.ownerUsername]"
                           (click)="$event.stopPropagation()"
                           class="flex items-center gap-2 group/user">
                          <div class="w-6 h-6 rounded-full bg-gradient-to-br from-vault-500 to-vault-700 flex items-center justify-center text-white text-[10px] font-semibold shrink-0">
                            {{ file.ownerUsername.charAt(0).toUpperCase() }}
                          </div>
                          <span class="text-[13px] text-vault-400 group-hover/user:text-vault-300 transition-colors">
                            {{ file.ownerUsername }}
                          </span>
                        </a>
                      } @else {
                        <span class="text-[13px] text-[#555]">—</span>
                      }
                    </td>
                    <td class="px-4 py-3.5">
                      <span class="text-[12px] text-[#555] font-mono bg-[#111] px-2 py-0.5 rounded border border-[#1a1a1a]">
                        {{ file.contentType.split('/')[1] ?? file.contentType }}
                      </span>
                    </td>
                    <td class="px-4 py-3.5 text-[13px] text-[#666]">{{ formatSize(file.sizeBytes) }}</td>
                    <td class="px-4 py-3.5 text-[13px] text-[#555]">{{ formatDate(file.createdAt) }}</td>
                    <td class="px-4 py-3.5 text-right">
                      <button (click)="$event.stopPropagation(); download(file)"
                              class="px-3 py-1.5 rounded-lg text-[12px] font-medium text-vault-400 bg-vault-500/10 border border-vault-500/20 hover:bg-vault-500/15 transition-all">
                        Descargar
                      </button>
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        }
      </div>

      <!-- Detail Panel -->
      @if (detailFile(); as file) {
        <div class="fixed inset-0 bg-black/50 backdrop-blur-sm z-30 lg:hidden" (click)="closeDetail()"></div>

        <div class="fixed top-14 right-0 w-full sm:w-[400px] h-[calc(100vh-3.5rem)] bg-[#0a0a0a]/95 backdrop-blur-xl border-l border-[#1a1a1a] z-30 animate-slide-in-right flex flex-col">
          <div class="px-6 py-4 border-b border-[#1a1a1a] flex items-center justify-between shrink-0">
            <h3 class="text-[14px] font-semibold text-white truncate pr-4">{{ file.originalName }}</h3>
            <button (click)="closeDetail()"
                    class="p-1.5 rounded-lg text-[#555] hover:text-white hover:bg-[#1a1a1a] transition-all shrink-0">
              <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="1.5">
                <path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12"/>
              </svg>
            </button>
          </div>

          <div class="flex-1 overflow-y-auto px-6 py-6">
            <div class="w-full rounded-2xl bg-[#111] border border-[#1a1a1a] flex items-center justify-center mb-6 overflow-hidden"
                 [class]="previewAspect(file.contentType)">
              <app-file-preview
                [blobUrl]="previewUrl()"
                [contentType]="file.contentType" />
            </div>

            <div class="space-y-4">
              <div>
                <p class="text-[11px] text-[#444] uppercase tracking-wider mb-1">Nombre del archivo</p>
                <p class="text-[13px] text-white break-all">{{ file.originalName }}</p>
              </div>
              <div class="grid grid-cols-2 gap-4">
                <div>
                  <p class="text-[11px] text-[#444] uppercase tracking-wider mb-1">Tamaño</p>
                  <p class="text-[13px] text-[#888]">{{ formatSize(file.sizeBytes) }}</p>
                </div>
                <div>
                  <p class="text-[11px] text-[#444] uppercase tracking-wider mb-1">Tipo</p>
                  <p class="text-[13px] text-[#888] font-mono break-all">{{ file.contentType }}</p>
                </div>
              </div>
              @if (file.ownerUsername) {
                <div>
                  <p class="text-[11px] text-[#444] uppercase tracking-wider mb-1">Compartido por</p>
                  <a [routerLink]="['/profile', file.ownerUsername]"
                     class="inline-flex items-center gap-2 group/user">
                    <div class="w-6 h-6 rounded-full bg-gradient-to-br from-vault-500 to-vault-700 flex items-center justify-center text-white text-[10px] font-semibold shrink-0">
                      {{ file.ownerUsername.charAt(0).toUpperCase() }}
                    </div>
                    <span class="text-[13px] text-vault-400 group-hover/user:text-vault-300 transition-colors">
                      {{ file.ownerUsername }}
                    </span>
                  </a>
                </div>
              }
              <div>
                <p class="text-[11px] text-[#444] uppercase tracking-wider mb-1">Compartido el</p>
                <p class="text-[13px] text-[#888]">{{ formatDate(file.createdAt) }}</p>
              </div>

              <!-- Security Scan -->
              <div>
                <p class="text-[11px] text-[#444] uppercase tracking-wider mb-2">Escaneo de Seguridad</p>
                <div class="px-3 py-2.5 rounded-xl border flex items-center gap-3"
                     [class]="file.scanStatus === 'CLEAN' ? 'bg-emerald-500/5 border-emerald-500/20' :
                              file.scanStatus === 'INFECTED' ? 'bg-red-500/5 border-red-500/20' :
                              'bg-[#111] border-[#1e1e1e]'">
                  @switch (file.scanStatus) {
                    @case ('CLEAN') {
                      <div class="w-8 h-8 rounded-lg bg-emerald-500/10 flex items-center justify-center shrink-0">
                        <svg class="w-4 h-4 text-emerald-400" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="2">
                          <path stroke-linecap="round" stroke-linejoin="round" d="M9 12.75L11.25 15 15 9.75m-3-7.036A11.959 11.959 0 013.598 6 11.99 11.99 0 003 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285z"/>
                        </svg>
                      </div>
                      <div>
                        <p class="text-[13px] text-emerald-400 font-medium">Archivo Limpio</p>
                        <p class="text-[11px] text-emerald-500/60">Sin amenazas detectadas — seguro</p>
                      </div>
                    }
                    @case ('INFECTED') {
                      <div class="w-8 h-8 rounded-lg bg-red-500/10 flex items-center justify-center shrink-0">
                        <svg class="w-4 h-4 text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="2">
                          <path stroke-linecap="round" stroke-linejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z"/>
                        </svg>
                      </div>
                      <div>
                        <p class="text-[13px] text-red-400 font-medium">Amenaza Detectada</p>
                        <p class="text-[11px] text-red-500/60">Este archivo puede ser dañino</p>
                      </div>
                    }
                    @case ('SCANNING') {
                      <div class="w-8 h-8 rounded-lg bg-blue-500/10 flex items-center justify-center shrink-0">
                        <svg class="w-4 h-4 text-blue-400 animate-spin" fill="none" viewBox="0 0 24 24">
                          <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="3"/>
                          <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/>
                        </svg>
                      </div>
                      <div>
                        <p class="text-[13px] text-blue-400 font-medium">Escaneando...</p>
                        <p class="text-[11px] text-blue-500/60">Análisis antivirus en progreso</p>
                      </div>
                    }
                    @default {
                      <div class="w-8 h-8 rounded-lg bg-amber-500/10 flex items-center justify-center shrink-0">
                        <svg class="w-4 h-4 text-amber-400 animate-pulse" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="2">
                          <path stroke-linecap="round" stroke-linejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z"/>
                        </svg>
                      </div>
                      <div>
                        <p class="text-[13px] text-amber-400 font-medium">Pendiente</p>
                        <p class="text-[11px] text-amber-500/60">Esperando escaneo antivirus</p>
                      </div>
                    }
                  }
                </div>
              </div>
            </div>
          </div>

          <div class="px-6 py-4 border-t border-[#1a1a1a] shrink-0">
            <button (click)="download(file)"
                    class="w-full py-2.5 rounded-xl text-[13px] font-medium text-white btn-primary text-center">
              Descargar
            </button>
          </div>
        </div>
      }
    </div>
  `,
})
export class SharedFilesComponent implements OnInit, OnDestroy {
  files = signal<FileInfo[]>([]);
  detailFile = signal<FileInfo | null>(null);
  previewUrl = signal<string | null>(null);
  private lastSseCount = 0;

  private readonly fileService = inject(FileService);
  private readonly sseService = inject(SSEService);

  constructor() {
    effect(() => {
      const events = this.sseService.fileEvents();
      if (events.length > this.lastSseCount) {
        const latest = events[events.length - 1];
        this.lastSseCount = events.length;
        this.fileService.listSharedWithMe().subscribe(files => this.files.set(files));
        const detail = this.detailFile();
        if (detail && latest.fileId === detail.id) {
          this.fileService.getInfo(detail.id).subscribe(f => {
            this.detailFile.set(f);
            this.loadPreview(f);
          });
        }
      }
    });
  }

  ngOnInit(): void {
    this.fileService.listSharedWithMe().subscribe(files => this.files.set(files));
  }

  ngOnDestroy(): void {
    this.revokePreview();
  }

  openDetail(file: FileInfo): void {
    this.revokePreview();
    this.detailFile.set(file);
    this.loadPreview(file);
  }

  closeDetail(): void {
    this.revokePreview();
    this.detailFile.set(null);
  }

  private loadPreview(file: FileInfo): void {
    this.revokePreview();
    const ct = file.contentType ?? '';
    const previewable = ct.startsWith('image/') || ct.startsWith('video/') || ct.startsWith('audio/') || ct.includes('pdf');
    if (previewable) {
      this.fileService.download(file.id).subscribe(blob => {
        this.revokePreview();
        this.previewUrl.set(URL.createObjectURL(blob));
      });
    } else {
      this.previewUrl.set(null);
    }
  }

  private revokePreview(): void {
    const url = this.previewUrl();
    if (url) {
      URL.revokeObjectURL(url);
      this.previewUrl.set(null);
    }
  }

  previewAspect(contentType: string): string {
    if (!contentType) return 'aspect-square';
    if (contentType.startsWith('video/')) return 'aspect-video';
    if (contentType.startsWith('audio/')) return 'h-40';
    if (contentType.includes('pdf')) return 'h-[500px]';
    return 'aspect-square';
  }

  download(file: FileInfo): void {
    this.fileService.download(file.id).subscribe(blob => {
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = file.originalName;
      a.click();
      URL.revokeObjectURL(url);
    });
  }

  getIcon(contentType: string): string {
    if (!contentType) return '📄';
    if (contentType.startsWith('image/')) return '🖼';
    if (contentType.startsWith('video/')) return '🎬';
    if (contentType.startsWith('audio/')) return '🎵';
    if (contentType.includes('pdf')) return '📕';
    return '📄';
  }

  getIconBg(contentType: string): string {
    if (!contentType) return 'bg-[#111]';
    if (contentType.startsWith('image/')) return 'bg-pink-500/10';
    if (contentType.startsWith('video/')) return 'bg-purple-500/10';
    if (contentType.startsWith('audio/')) return 'bg-amber-500/10';
    if (contentType.includes('pdf')) return 'bg-red-500/10';
    return 'bg-[#111]';
  }

  formatSize(bytes: number): string {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
  }

  formatDate(date: string): string {
    return new Date(date).toLocaleDateString('es-ES', {
      month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit',
    });
  }
}
