import { Component, inject, output, signal } from '@angular/core';
import { FileService } from './file.service';
import { HttpEventType } from '@angular/common/http';
import { FileInfo } from '../../shared/models';
import { ScanBadgeComponent } from './scan-badge.component';

@Component({
  selector: 'app-upload-zone',
  standalone: true,
  imports: [ScanBadgeComponent],
  template: `
    <div
      class="rounded-2xl p-10 text-center transition-all duration-300 cursor-pointer border-2 border-dashed"
      [class]="isDragging()
        ? 'bg-vault-500/5 border-vault-500/40'
        : 'bg-[#0a0a0a] border-[#222] hover:border-[#333]'"
      (dragover)="onDragOver($event)"
      (dragleave)="isDragging.set(false)"
      (drop)="onDrop($event)">

      @if (uploading()) {
        <div class="space-y-4">
          <div class="w-14 h-14 mx-auto rounded-2xl bg-vault-500/10 flex items-center justify-center">
            <svg class="w-7 h-7 text-vault-400 animate-spin" fill="none" viewBox="0 0 24 24">
              <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="3"/>
              <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/>
            </svg>
          </div>
          <div>
            <p class="text-[14px] font-medium text-white">Subiendo... {{ progress() }}%</p>
            <p class="text-[12px] text-[#555] mt-1">Por favor espera</p>
          </div>
          <div class="w-56 mx-auto bg-[#1a1a1a] rounded-full h-1.5 overflow-hidden">
            <div class="h-full rounded-full transition-all duration-300 ease-out"
                 style="background: linear-gradient(90deg, #7c3aed, #8b5cf6);"
                 [style.width.%]="progress()"></div>
          </div>
        </div>
      } @else if (uploadResults().length > 0) {
        <!-- Upload results with scan status -->
        <div class="space-y-3">
          <div class="w-14 h-14 mx-auto rounded-2xl bg-emerald-500/10 flex items-center justify-center">
            <svg class="w-7 h-7 text-emerald-400" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="1.5">
              <path stroke-linecap="round" stroke-linejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/>
            </svg>
          </div>
          <p class="text-[14px] font-medium text-white">Subida Completa</p>
          <div class="space-y-2 max-w-sm mx-auto">
            @for (result of uploadResults(); track result.id) {
              <div class="flex items-center gap-3 px-4 py-2.5 rounded-xl bg-[#111]/80 border border-[#1e1e1e] backdrop-blur-sm text-left">
                <span class="text-base shrink-0">{{ getFileIcon(result.contentType) }}</span>
                <span class="text-[12px] text-white flex-1 truncate">{{ result.originalName }}</span>
                <app-scan-badge [status]="result.scanStatus" />
              </div>
            }
          </div>
          <button (click)="uploadResults.set([])"
                  class="mt-2 text-[12px] text-[#666] hover:text-white transition-colors">
            Cerrar
          </button>
        </div>
      } @else {
        <div class="space-y-4">
          <div class="w-14 h-14 mx-auto rounded-2xl bg-[#111] flex items-center justify-center">
            <svg class="w-7 h-7 text-[#444]" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="1.5">
              <path stroke-linecap="round" stroke-linejoin="round"
                    d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5m-13.5-9L12 3m0 0l4.5 4.5M12 3v13.5"/>
            </svg>
          </div>
          <div>
            <p class="text-[14px] text-[#888]">
              Arrastra archivos aquí o
              <label class="text-vault-400 hover:text-vault-300 cursor-pointer font-semibold">
                explora
                <input type="file" multiple class="hidden" (change)="onFileSelected($event)" />
              </label>
            </p>
            <p class="text-[12px] text-[#333] mt-2">Máx. 100 MB por archivo · Cualquier formato</p>
          </div>
        </div>
      }
    </div>
  `,
})
export class UploadZoneComponent {
  fileUploaded = output<void>();

  isDragging = signal(false);
  uploading = signal(false);
  progress = signal(0);
  uploadResults = signal<FileInfo[]>([]);

  private readonly fileService = inject(FileService);

  onDragOver(event: DragEvent): void {
    event.preventDefault();
    this.isDragging.set(true);
  }

  onDrop(event: DragEvent): void {
    event.preventDefault();
    this.isDragging.set(false);
    const files = event.dataTransfer?.files;
    if (files && files.length > 0) {
      this.uploadFiles(Array.from(files));
    }
  }

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (input.files && input.files.length > 0) {
      this.uploadFiles(Array.from(input.files));
    }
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

  private uploadFiles(files: File[]): void {
    this.uploading.set(true);
    this.progress.set(0);
    this.uploadResults.set([]);

    const results: FileInfo[] = [];
    let completed = 0;
    for (const file of files) {
      this.fileService.upload(file).subscribe({
        next: (event) => {
          if (event.type === HttpEventType.UploadProgress && event.total) {
            this.progress.set(Math.round((event.loaded / event.total) * 100));
          }
          if (event.type === HttpEventType.Response && event.body) {
            results.push(event.body);
          }
        },
        complete: () => {
          completed++;
          if (completed === files.length) {
            this.uploading.set(false);
            this.uploadResults.set(results);
            this.fileUploaded.emit();
          }
        },
        error: () => {
          this.uploading.set(false);
        },
      });
    }
  }
}
