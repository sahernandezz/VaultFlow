import { Component, OnInit, inject, signal, computed } from '@angular/core';
import { FileService } from '../files/file.service';
import { FileInfo, FileStats } from '../../shared/models';
import { SSEService } from '../../shared/services/sse.service';
import { RouterLink } from '@angular/router';
import { FileThumbnailComponent } from '../../shared/components/file-thumbnail.component';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [RouterLink, FileThumbnailComponent],
  template: `
    <div class="space-y-8 max-w-6xl animate-fade-in">
      <!-- Header -->
      <div>
        <h1 class="text-2xl font-semibold text-white tracking-tight">Panel de Control</h1>
        <p class="text-sm text-[#555] mt-1">Resumen de tu almacenamiento y seguridad de archivos</p>
      </div>

      <!-- Stats Cards -->
      <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div class="dark-card p-5">
          <div class="flex items-start justify-between">
            <div>
              <p class="text-[12px] font-medium text-[#555]">Archivos Subidos</p>
              <p class="text-3xl font-semibold text-white mt-1.5 tracking-tight">{{ stats().totalFiles }}</p>
            </div>
            <div class="w-10 h-10 rounded-xl bg-vault-500/10 flex items-center justify-center">
              <svg class="w-5 h-5 text-vault-400" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="1.5">
                <path stroke-linecap="round" stroke-linejoin="round" d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z"/>
              </svg>
            </div>
          </div>
        </div>

        <div class="dark-card p-5">
          <div class="flex items-start justify-between">
            <div>
              <p class="text-[12px] font-medium text-[#555]">Espacio Usado</p>
              <p class="text-3xl font-semibold text-white mt-1.5 tracking-tight">{{ formatSize(stats().totalBytes) }}</p>
            </div>
            <div class="w-10 h-10 rounded-xl bg-blue-500/10 flex items-center justify-center">
              <svg class="w-5 h-5 text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="1.5">
                <path stroke-linecap="round" stroke-linejoin="round" d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4"/>
              </svg>
            </div>
          </div>
        </div>
      </div>

      <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <!-- Recent Files -->
        <div class="lg:col-span-2 dark-card-static overflow-x-auto">
          <div class="px-5 py-4 border-b border-[#1a1a1a] flex items-center justify-between">
            <div>
              <h2 class="text-[14px] font-semibold text-white">Archivos Recientes</h2>
              <p class="text-[11px] text-[#555] mt-0.5">Últimos archivos subidos</p>
            </div>
            <a routerLink="/files" class="text-[12px] text-vault-400 hover:text-vault-300 transition-colors">Ver todos →</a>
          </div>
          @if (recentFiles().length === 0) {
            <div class="py-12 text-center">
              <p class="text-[13px] text-[#555]">No hay archivos</p>
            </div>
          } @else {
            <div class="divide-y divide-[#111]">
              @for (file of recentFiles(); track file.id) {
                <a routerLink="/files" class="px-5 py-3 flex items-center gap-3 hover:bg-[#111] transition-colors cursor-pointer">
                  <app-file-thumbnail [fileId]="file.id" [contentType]="file.contentType" size="md" />
                  <div class="flex-1 min-w-0">
                    <p class="text-[13px] font-medium text-white truncate">{{ file.originalName }}</p>
                    <p class="text-[11px] text-[#555]">{{ formatSize(file.sizeBytes) }} · {{ formatDate(file.createdAt) }}</p>
                  </div>
                  <span class="text-[11px] text-[#555] font-mono bg-[#111] px-2 py-0.5 rounded border border-[#1a1a1a] shrink-0">{{ file.contentType.split('/')[1] ?? file.contentType }}</span>
                </a>
              }
            </div>
          }
        </div>

        <!-- Storage Breakdown -->
        <div class="dark-card-static overflow-x-auto">
          <div class="px-5 py-4 border-b border-[#1a1a1a]">
            <h2 class="text-[14px] font-semibold text-white">Resumen de Almacenamiento</h2>
            <p class="text-[11px] text-[#555] mt-0.5">Por tipo de archivo</p>
          </div>
          <div class="p-5 space-y-3">
            @for (cat of storageBreakdown(); track cat.label) {
              <div>
                <div class="flex items-center justify-between mb-1.5">
                  <span class="text-[12px] text-[#888]">{{ cat.label }}</span>
                  <span class="text-[11px] text-[#555] font-mono">{{ formatSize(cat.bytes) }}</span>
                </div>
                <div class="w-full h-1.5 bg-[#1a1a1a] rounded-full overflow-hidden">
                  <div class="h-full rounded-full transition-all duration-500"
                       [style.width.%]="cat.percent"
                       [style.background]="cat.color"></div>
                </div>
              </div>
            }
            @if (storageBreakdown().length === 0) {
              <p class="text-[13px] text-[#555] text-center py-4">Sin datos</p>
            }
          </div>
        </div>
      </div>

      <!-- Real-Time Activity -->
      <div class="dark-card-static overflow-x-auto">
        <div class="px-5 py-4 flex items-center justify-between border-b border-[#1a1a1a]">
          <div>
            <h2 class="text-[14px] font-semibold text-white">Actividad en Vivo</h2>
            <p class="text-[11px] text-[#555] mt-0.5">Resultados de escaneo</p>
          </div>
          <div class="flex items-center gap-2 px-2.5 py-1 rounded-full border"
               [class]="sseService.connectionStatus() === 'connected' ? 'bg-emerald-500/10 border-emerald-500/20' : 'bg-red-500/10 border-red-500/20'">
            <span class="relative flex h-1.5 w-1.5">
              @if (sseService.connectionStatus() === 'connected') {
                <span class="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span class="relative inline-flex rounded-full h-1.5 w-1.5 bg-emerald-500"></span>
              } @else {
                <span class="relative inline-flex rounded-full h-1.5 w-1.5 bg-red-500"></span>
              }
            </span>
            <span class="text-[11px] font-medium"
                  [class]="sseService.connectionStatus() === 'connected' ? 'text-emerald-400' : 'text-red-400'">
              {{ sseService.connectionStatus() === 'connected' ? 'En Vivo' : 'Desconectado' }}
            </span>
          </div>
        </div>
        <div class="divide-y divide-[#111] max-h-[300px] overflow-y-auto">
          @for (event of sseService.events().slice().reverse(); track $index) {
            <div class="px-5 py-3 flex items-center gap-3 hover:bg-[#111] transition-colors">
              <div class="w-8 h-8 rounded-lg flex items-center justify-center text-sm shrink-0"
                   [class]="event.type === 'FILE_CLEAN' ? 'bg-emerald-500/10 text-emerald-400' : event.type === 'FILE_INFECTED' ? 'bg-red-500/10 text-red-400' : 'bg-blue-500/10 text-blue-400'">
                {{ event.type === 'FILE_CLEAN' ? '✓' : event.type === 'FILE_INFECTED' ? '!' : '⚙' }}
              </div>
              <div class="flex-1 min-w-0">
                <p class="text-[13px] font-medium text-white truncate">{{ event.fileName ?? event.type }}</p>
                <p class="text-[11px] text-[#555]">{{ event.detail }}</p>
              </div>
              <span class="text-[10px] text-[#333] font-mono shrink-0">{{ event.timestamp }}</span>
            </div>
          } @empty {
            <div class="py-12 text-center">
              <p class="text-[13px] text-[#555]">Sin eventos</p>
              <p class="text-[11px] text-[#333] mt-1">Sube un archivo para ver los resultados en vivo</p>
            </div>
          }
        </div>
      </div>
    </div>
  `,
})
export class DashboardComponent implements OnInit {
  stats = signal<FileStats>({ totalFiles: 0, totalBytes: 0 });
  allFiles = signal<FileInfo[]>([]);

  recentFiles = computed(() =>
    [...this.allFiles()]
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .slice(0, 6)
  );

  storageBreakdown = computed(() => {
    const files = this.allFiles();
    if (files.length === 0) return [];
    const groups: Record<string, { bytes: number; label: string; color: string }> = {};
    const colorMap: Record<string, string> = {
      image: '#ec4899', video: '#a855f7', audio: '#f59e0b',
      application: '#3b82f6', text: '#10b981', other: '#6b7280',
    };
    for (const f of files) {
      const prefix = f.contentType?.split('/')[0] ?? 'other';
      if (!groups[prefix]) {
        groups[prefix] = {
          bytes: 0,
          label: prefix.charAt(0).toUpperCase() + prefix.slice(1),
          color: colorMap[prefix] ?? colorMap['other'],
        };
      }
      groups[prefix].bytes += f.sizeBytes;
    }
    const total = files.reduce((s, f) => s + f.sizeBytes, 0) || 1;
    return Object.values(groups)
      .map(g => ({ ...g, percent: (g.bytes / total) * 100 }))
      .sort((a, b) => b.bytes - a.bytes);
  });

  private readonly fileService = inject(FileService);
  readonly sseService = inject(SSEService);

  constructor() {}

  ngOnInit(): void {
    this.fileService.stats().subscribe(s => this.stats.set(s));
    this.fileService.list(undefined, true).subscribe(files => {
      this.allFiles.set(files);
    });
  }

  getFileIcon(contentType: string): string {
    if (!contentType) return '📄';
    if (contentType.startsWith('image/')) return '🖼';
    if (contentType.startsWith('video/')) return '🎬';
    if (contentType.startsWith('audio/')) return '🎵';
    if (contentType.includes('pdf')) return '📕';
    if (contentType.includes('zip') || contentType.includes('rar')) return '📦';
    if (contentType.includes('text')) return '📝';
    return '📄';
  }

  getFileIconBg(contentType: string): string {
    if (!contentType) return 'bg-[#111]';
    if (contentType.startsWith('image/')) return 'bg-pink-500/10';
    if (contentType.startsWith('video/')) return 'bg-purple-500/10';
    if (contentType.startsWith('audio/')) return 'bg-yellow-500/10';
    if (contentType.includes('pdf')) return 'bg-red-500/10';
    if (contentType.includes('zip') || contentType.includes('rar')) return 'bg-blue-500/10';
    if (contentType.includes('text')) return 'bg-green-500/10';
    return 'bg-[#111]';
  }

  formatSize(bytes: number): string {
    if (bytes === 0) return '0 B';
    const k = 1024, sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  }

  formatDate(dateString: string): string {
    const options: Intl.DateTimeFormatOptions = {
      year: 'numeric', month: 'short', day: 'numeric',
      hour: '2-digit', minute: '2-digit', second: '2-digit',
      hour12: false,
    };
    return new Date(dateString).toLocaleString('es-ES', options);
  }
}
