import { Component, OnInit, inject, signal } from '@angular/core';
import { FileService } from '../files/file.service';
import { ScanBadgeComponent } from '../files/scan-badge.component';
import { ConfirmModalComponent } from '../../shared/components/confirm-modal.component';
import { FileThumbnailComponent } from '../../shared/components/file-thumbnail.component';
import { FileInfo } from '../../shared/models';

@Component({
  selector: 'app-trash',
  standalone: true,
  imports: [ConfirmModalComponent, FileThumbnailComponent, ScanBadgeComponent],
  template: `
    <div class="animate-fade-in">
      <div class="flex items-center justify-between mb-6">
        <div class="flex items-center gap-4">
          <h1 class="text-2xl font-semibold text-white tracking-tight">Papelera</h1>
          <span class="text-[13px] text-[#444] mt-1">{{ files().length }} elementos</span>
        </div>
        @if (files().length > 0) {
          <button (click)="confirmEmptyTrash()"
                  class="px-4 py-2 text-[13px] font-medium text-red-400 bg-red-500/10 border border-red-500/20 rounded-xl hover:bg-red-500/15 transition-all">
            Vaciar Papelera
          </button>
        }
      </div>

      @if (files().length === 0) {
        <div class="text-center py-20">
          <div class="w-16 h-16 mx-auto rounded-2xl bg-[#111] flex items-center justify-center mb-5">
            <svg class="w-7 h-7 text-[#333]" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="1.5">
              <path stroke-linecap="round" stroke-linejoin="round" d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 00-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 00-7.5 0"/>
            </svg>
          </div>
          <p class="text-[15px] text-[#555] font-medium">La papelera está vacía</p>
          <p class="text-sm text-[#333] mt-1">Los archivos eliminados aparecerán aquí</p>
        </div>
      } @else {
        <div class="dark-card-static overflow-x-auto">
          <table class="w-full">
            <thead>
              <tr class="border-b border-[#1a1a1a]">
                <th class="text-left px-4 py-3.5 text-[11px] font-semibold text-[#444] uppercase tracking-wider">Nombre</th>
                <th class="text-left px-4 py-3.5 text-[11px] font-semibold text-[#444] uppercase tracking-wider">Tipo</th>
                <th class="text-left px-4 py-3.5 text-[11px] font-semibold text-[#444] uppercase tracking-wider">Tamaño</th>
                <th class="text-left px-4 py-3.5 text-[11px] font-semibold text-[#444] uppercase tracking-wider">Eliminado</th>
                <th class="text-right px-4 py-3.5 text-[11px] font-semibold text-[#444] uppercase tracking-wider">Acciones</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-[#111]">
              @for (file of files(); track file.id) {
                <tr class="hover:bg-[#111] transition-colors duration-150 group">
                  <td class="px-4 py-3.5">
                    <div class="flex items-center gap-3">
                      <app-file-thumbnail [fileId]="file.id" [contentType]="file.contentType" size="md" />
                      <span class="text-[13px] font-medium text-[#888] truncate max-w-[250px]">{{ file.originalName }}</span>
                      <app-scan-badge [status]="file.scanStatus" />
                    </div>
                  </td>
                  <td class="px-4 py-3.5">
                    <span class="text-[12px] text-[#555] font-mono bg-[#111] px-2 py-0.5 rounded border border-[#1a1a1a]">
                      {{ file.contentType.split('/')[1] ?? file.contentType }}
                    </span>
                  </td>
                  <td class="px-4 py-3.5 text-[13px] text-[#666]">{{ formatSize(file.sizeBytes) }}</td>
                  <td class="px-4 py-3.5 text-[13px] text-[#555]">{{ formatDate(file.deletedAt ?? file.createdAt) }}</td>
                  <td class="px-4 py-3.5 text-right">
                    <div class="flex items-center justify-end gap-1">
                      @if (file.scanStatus !== 'INFECTED') {
                        <button (click)="restore(file)"
                                class="px-3 py-1.5 rounded-lg text-[12px] font-medium text-vault-400 bg-vault-500/10 border border-vault-500/20 hover:bg-vault-500/15 transition-all"
                                title="Restaurar">
                          Restaurar
                        </button>
                      }
                      <button (click)="confirmPermanentDelete(file)"
                              class="px-3 py-1.5 rounded-lg text-[12px] font-medium text-red-400 bg-red-500/10 border border-red-500/20 hover:bg-red-500/15 transition-all"
                              title="Eliminar permanentemente">
                        Eliminar
                      </button>
                    </div>
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      }
    </div>

    @if (deleteModal()) {
      <app-confirm-modal
        [title]="deleteModal()!.title"
        [message]="deleteModal()!.message"
        [confirmText]="'Eliminar Permanentemente'"
        [variant]="'danger'"
        (confirm)="executePermanentDelete()"
        (cancel)="deleteModal.set(null)" />
    }
  `,
})
export class TrashComponent implements OnInit {
  files = signal<FileInfo[]>([]);
  deleteModal = signal<{ title: string; message: string; ids: string[] } | null>(null);

  private readonly fileService = inject(FileService);

  ngOnInit(): void {
    this.loadTrash();
  }

  loadTrash(): void {
    this.fileService.listTrash().subscribe(files => this.files.set(files));
  }

  restore(file: FileInfo): void {
    this.fileService.restoreFile(file.id).subscribe(() => this.loadTrash());
  }

  confirmPermanentDelete(file: FileInfo): void {
    this.deleteModal.set({
      title: 'Eliminar permanentemente',
      message: `"${file.originalName}" se eliminará permanentemente. Esta acción no se puede deshacer.`,
      ids: [file.id],
    });
  }

  confirmEmptyTrash(): void {
    this.deleteModal.set({
      title: 'Vaciar papelera',
      message: `Los ${this.files().length} archivos en la papelera se eliminarán permanentemente. Esta acción no se puede deshacer.`,
      ids: this.files().map(f => f.id),
    });
  }

  executePermanentDelete(): void {
    const modal = this.deleteModal();
    if (!modal) return;
    let completed = 0;
    for (const id of modal.ids) {
      this.fileService.permanentDelete(id).subscribe(() => {
        completed++;
        if (completed === modal.ids.length) {
          this.deleteModal.set(null);
          this.loadTrash();
        }
      });
    }
  }

  getIcon(contentType: string): string {
    if (!contentType) return '📄';
    if (contentType.startsWith('image/')) return '🖼';
    if (contentType.startsWith('video/')) return '🎬';
    if (contentType.startsWith('audio/')) return '🎵';
    if (contentType.includes('pdf')) return '📕';
    if (contentType.includes('zip') || contentType.includes('rar')) return '📦';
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
