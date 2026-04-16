import { Component, OnInit, inject, signal } from '@angular/core';
import { QuarantineService } from './quarantine.service';
import { ConfirmModalComponent } from '../../shared/components/confirm-modal.component';
import { FileInfo } from '../../shared/models';

@Component({
  selector: 'app-quarantine',
  standalone: true,
  imports: [ConfirmModalComponent],
  template: `
    <div class="space-y-6 max-w-6xl animate-fade-in">
      <!-- Header -->
      <div>
        <h1 class="text-2xl font-semibold text-white tracking-tight flex items-center gap-3">
          <div class="w-10 h-10 rounded-xl bg-red-500/10 flex items-center justify-center">
            <svg class="w-5 h-5 text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="1.5">
              <path stroke-linecap="round" stroke-linejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z"/>
            </svg>
          </div>
          Cuarentena
        </h1>
        <p class="text-sm text-[#555] mt-1 ml-[52px]">Archivos infectados cifrados con AES-256 para auditoría</p>
      </div>

      <!-- Stats -->
      <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div class="dark-card p-5">
          <p class="text-[12px] font-medium text-[#555]">Amenazas en Cuarentena</p>
          <p class="text-3xl font-semibold text-red-400 mt-1.5 tracking-tight">{{ files().length }}</p>
        </div>
        <div class="dark-card p-5">
          <p class="text-[12px] font-medium text-[#555]">Usuarios Afectados</p>
          <p class="text-3xl font-semibold text-amber-400 mt-1.5 tracking-tight">{{ affectedUsers() }}</p>
        </div>
        <div class="dark-card p-5">
          <p class="text-[12px] font-medium text-[#555]">Tamaño Total</p>
          <p class="text-3xl font-semibold text-white mt-1.5 tracking-tight">{{ formatSize(totalSize()) }}</p>
        </div>
      </div>

      <!-- Table -->
      <div class="dark-card-static overflow-x-auto">
        <div class="px-6 py-5 border-b border-[#1a1a1a] flex items-center justify-between">
          <h2 class="text-[15px] font-semibold text-white">Archivos en Cuarentena</h2>
        </div>

        @if (files().length === 0) {
          <div class="py-16 text-center">
            <div class="w-16 h-16 mx-auto rounded-2xl bg-emerald-500/10 flex items-center justify-center mb-5">
              <svg class="w-7 h-7 text-emerald-400" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="1.5">
                <path stroke-linecap="round" stroke-linejoin="round" d="M9 12.75L11.25 15 15 9.75m-3-7.036A11.959 11.959 0 013.598 6 11.99 11.99 0 003 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285z"/>
              </svg>
            </div>
            <p class="text-sm text-[#555] font-medium">Sin amenazas detectadas</p>
            <p class="text-[13px] text-[#333] mt-1">Todos los archivos están limpios</p>
          </div>
        } @else {
          <table class="w-full">
            <thead>
              <tr class="border-b border-[#1a1a1a]">
                <th class="text-left px-6 py-3.5 text-[11px] font-semibold text-[#444] uppercase tracking-wider">Archivo</th>
                <th class="text-left px-6 py-3.5 text-[11px] font-semibold text-[#444] uppercase tracking-wider">Amenaza</th>
                <th class="text-left px-6 py-3.5 text-[11px] font-semibold text-[#444] uppercase tracking-wider">Usuario</th>
                <th class="text-left px-6 py-3.5 text-[11px] font-semibold text-[#444] uppercase tracking-wider">Fecha</th>
                <th class="text-right px-6 py-3.5 text-[11px] font-semibold text-[#444] uppercase tracking-wider">Acciones</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-[#111]">
              @for (file of files(); track file.id) {
                <tr class="hover:bg-[#111] transition-colors duration-150">
                  <!-- File -->
                  <td class="px-6 py-4">
                    <div class="flex items-center gap-3">
                      <div class="w-9 h-9 rounded-xl bg-red-500/10 flex items-center justify-center shrink-0">
                        <svg class="w-4.5 h-4.5 text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="1.5">
                          <path stroke-linecap="round" stroke-linejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m2.25 0H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z"/>
                        </svg>
                      </div>
                      <div class="min-w-0">
                        <p class="text-[13px] font-medium text-white truncate max-w-[200px]">{{ file.originalName }}</p>
                        <p class="text-[11px] text-[#555]">{{ formatSize(file.sizeBytes) }} · {{ file.contentType }}</p>
                      </div>
                    </div>
                  </td>

                  <!-- Threat detail -->
                  <td class="px-6 py-4">
                    <div class="flex items-center gap-2">
                      <span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-semibold tracking-wide uppercase bg-red-500/10 text-red-400 border border-red-500/20">
                        <span class="w-1.5 h-1.5 rounded-full bg-red-400"></span>
                        Infectado
                      </span>
                    </div>
                    @if (file.threatDetail) {
                      <p class="text-[11px] text-red-400/70 mt-1 font-mono truncate max-w-[250px]" [title]="file.threatDetail">
                        {{ file.threatDetail }}
                      </p>
                    }
                  </td>

                  <!-- User -->
                  <td class="px-6 py-4">
                    <div class="flex items-center gap-2">
                      <div class="w-7 h-7 rounded-full bg-gradient-to-br from-[#444] to-[#666] flex items-center justify-center text-white text-[10px] font-semibold shrink-0">
                        {{ (file.ownerUsername ?? '?').charAt(0).toUpperCase() }}
                      </div>
                      <span class="text-[13px] text-[#888]">{{ file.ownerUsername ?? 'Desconocido' }}</span>
                    </div>
                  </td>

                  <!-- Date -->
                  <td class="px-6 py-4 text-[13px] text-[#555]">{{ formatDate(file.deletedAt ?? file.createdAt) }}</td>

                  <!-- Actions -->
                  <td class="px-6 py-4 text-right">
                    <div class="flex items-center justify-end gap-1.5">
                      <button (click)="downloadFile(file)"
                              class="px-3 py-1.5 rounded-lg text-[12px] font-medium text-amber-400 bg-amber-500/10 border border-amber-500/20 hover:bg-amber-500/15 transition-all flex items-center gap-1.5"
                              title="Descargar ZIP cifrado">
                        <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="1.5">
                          <path stroke-linecap="round" stroke-linejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5M16.5 12L12 16.5m0 0L7.5 12m4.5 4.5V3"/>
                        </svg>
                        ZIP
                      </button>
                      <button (click)="confirmDelete(file)"
                              class="px-3 py-1.5 rounded-lg text-[12px] font-medium text-red-400 bg-red-500/10 border border-red-500/20 hover:bg-red-500/15 transition-all flex items-center gap-1.5">
                        <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="1.5">
                          <path stroke-linecap="round" stroke-linejoin="round" d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79"/>
                        </svg>
                        Eliminar
                      </button>
                    </div>
                  </td>
                </tr>
              }
            </tbody>
          </table>
        }
      </div>

      <!-- Info box -->
      <div class="dark-card-static p-5 flex items-start gap-4">
        <div class="w-10 h-10 rounded-xl bg-vault-500/10 flex items-center justify-center shrink-0 mt-0.5">
          <svg class="w-5 h-5 text-vault-400" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="1.5">
            <path stroke-linecap="round" stroke-linejoin="round" d="M16.5 10.5V6.75a4.5 4.5 0 10-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 002.25-2.25v-6.75a2.25 2.25 0 00-2.25-2.25H6.75a2.25 2.25 0 00-2.25 2.25v6.75a2.25 2.25 0 002.25 2.25z"/>
          </svg>
        </div>
        <div>
          <h3 class="text-[14px] font-semibold text-white">Archivos cifrados con AES-256</h3>
          <p class="text-[13px] text-[#555] mt-1">Los archivos infectados se almacenan en un ZIP protegido con contraseña para fines de auditoría y análisis forense. Al descargar recibirás el ZIP cifrado — no se puede abrir sin la contraseña de cuarentena del sistema.</p>
        </div>
      </div>
    </div>

    @if (deleteModal()) {
      <app-confirm-modal
        [title]="deleteModal()!.title"
        [message]="deleteModal()!.message"
        [confirmText]="'Eliminar Permanentemente'"
        [variant]="'danger'"
        (confirm)="executeDelete()"
        (cancel)="deleteModal.set(null)" />
    }
  `,
})
export class QuarantineComponent implements OnInit {
  files = signal<FileInfo[]>([]);
  deleteModal = signal<{ title: string; message: string; id: string } | null>(null);

  private readonly quarantineService = inject(QuarantineService);

  affectedUsers = () => new Set(this.files().map(f => f.ownerId)).size;
  totalSize = () => this.files().reduce((sum, f) => sum + f.sizeBytes, 0);

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.quarantineService.list().subscribe(files => this.files.set(files));
  }

  downloadFile(file: FileInfo): void {
    this.quarantineService.download(file.id).subscribe(blob => {
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = file.originalName + '.quarantine.zip';
      a.click();
      URL.revokeObjectURL(url);
    });
  }

  confirmDelete(file: FileInfo): void {
    this.deleteModal.set({
      title: 'Eliminar de cuarentena',
      message: `"${file.originalName}" se eliminará permanentemente del almacenamiento. Esta acción no se puede deshacer y se perderá la evidencia de auditoría.`,
      id: file.id,
    });
  }

  executeDelete(): void {
    const modal = this.deleteModal();
    if (!modal) return;
    this.quarantineService.delete(modal.id).subscribe(() => {
      this.deleteModal.set(null);
      this.load();
    });
  }

  formatSize(bytes: number): string {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
  }

  formatDate(date: string): string {
    if (!date) return '—';
    return new Date(date).toLocaleDateString('es-ES', {
      month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit',
    });
  }
}

