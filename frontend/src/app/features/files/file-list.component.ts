import { Component, input, output } from '@angular/core';
import { FileInfo } from '../../shared/models';
import { CtxMenuState } from './context-menu.component';
import { ScanBadgeComponent } from './scan-badge.component';
import { FileThumbnailComponent } from '../../shared/components/file-thumbnail.component';

@Component({
  selector: 'app-file-list',
  standalone: true,
  imports: [ScanBadgeComponent, FileThumbnailComponent],
  template: `
    @if (files().length === 0) {
      <div class="text-center py-20">
        <div class="w-16 h-16 mx-auto rounded-2xl bg-[#111] flex items-center justify-center mb-5">
          <svg class="w-7 h-7 text-[#333]" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="1.5">
            <path stroke-linecap="round" stroke-linejoin="round"
                  d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z"/>
          </svg>
        </div>
        <p class="text-[15px] text-[#555] font-medium">No se encontraron archivos</p>
        <p class="text-sm text-[#333] mt-1">Sube tu primer archivo para comenzar</p>
      </div>
    } @else {
      <div class="dark-card-static overflow-x-auto">
        <table class="w-full">
          <thead>
            <tr class="border-b border-[#1a1a1a]">
              <th class="w-12 px-4 py-3.5">
                <input type="checkbox" class="checkbox-vault" />
              </th>
              <th class="text-left px-4 py-3.5 text-[11px] font-semibold text-[#444] uppercase tracking-wider">Nombre</th>
              <th class="text-left px-4 py-3.5 text-[11px] font-semibold text-[#444] uppercase tracking-wider">Tipo</th>
              <th class="text-left px-4 py-3.5 text-[11px] font-semibold text-[#444] uppercase tracking-wider">Tamaño</th>
              <th class="text-left px-4 py-3.5 text-[11px] font-semibold text-[#444] uppercase tracking-wider">Fecha</th>
              <th class="text-right px-4 py-3.5 text-[11px] font-semibold text-[#444] uppercase tracking-wider">Acciones</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-[#111]">
            @for (file of files(); track file.id) {
              <tr class="hover:bg-[#111] transition-colors duration-150 group cursor-pointer"
                  [class]="selectedIds().has(file.id) ? 'bg-vault-500/5' : ''"
                  (click)="fileClicked.emit(file)"
                  (contextmenu)="$event.preventDefault(); fileContextMenu.emit({file, x: $event.clientX, y: $event.clientY})">
                <td class="w-12 px-4 py-3.5">
                  <input type="checkbox"
                         class="checkbox-vault"
                         [checked]="selectedIds().has(file.id)"
                         (click)="$event.stopPropagation()"
                         (change)="fileSelected.emit(file.id)" />
                </td>
                <td class="px-4 py-3.5">
                  <div class="flex items-center gap-3">
                    <app-file-thumbnail [fileId]="file.id" [contentType]="file.contentType" size="md" />
                    <span class="text-[13px] font-medium text-white truncate max-w-[200px]">{{ file.originalName }}</span>
                    <app-scan-badge [status]="file.scanStatus" />
                  </div>
                </td>
                <td class="px-4 py-3.5">
                  <span class="text-[12px] text-[#555] font-mono bg-[#111] px-2 py-0.5 rounded border border-[#1a1a1a]">{{ file.contentType.split('/')[1] ?? file.contentType }}</span>
                </td>
                <td class="px-4 py-3.5 text-[13px] text-[#666]">{{ fmtSize(file.sizeBytes) }}</td>
                <td class="px-4 py-3.5 text-[13px] text-[#555]">{{ fmtDate(file.createdAt) }}</td>
                <td class="px-4 py-3.5 text-right">
                  <div class="flex items-center justify-end gap-1 opacity-0 group-hover:opacity-100 transition-opacity duration-150">
                    @if (file.scanStatus === 'CLEAN') {
                      <button (click)="$event.stopPropagation(); fileDownloaded.emit(file.id)"
                              class="p-2 rounded-lg text-[#555] hover:text-vault-400 hover:bg-vault-500/10 transition-all duration-150"
                              title="Descargar">
                        <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="1.5">
                          <path stroke-linecap="round" stroke-linejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5M16.5 12L12 16.5m0 0L7.5 12m4.5 4.5V3"/>
                        </svg>
                      </button>
                    }
                  </div>
                </td>
              </tr>
            }
          </tbody>
        </table>
      </div>
    }
  `,
})
export class FileListComponent {
  files = input.required<FileInfo[]>();
  selectedIds = input<Set<string>>(new Set());
  fileDeleted = output<void>();
  fileDownloaded = output<string>();
  fileClicked = output<FileInfo>();
  fileSelected = output<string>();
  fileContextMenu = output<CtxMenuState>();



  fmtSize(bytes: number): string {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
  }

  fmtDate(date: string): string {
    return new Date(date).toLocaleDateString('es-ES', {
      month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit',
    });
  }
}

