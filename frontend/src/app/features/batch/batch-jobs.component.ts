import { Component, OnInit, inject, signal } from '@angular/core';
import { BatchService } from './batch.service';
import { JobStatus, StorageReport } from '../../shared/models';
import { SSEService } from '../../shared/services/sse.service';
import { FilePreviewComponent } from '../files/file-preview.component';

@Component({
  selector: 'app-batch-jobs',
  standalone: true,
  imports: [FilePreviewComponent],
  template: `
    <div class="space-y-8 max-w-6xl animate-fade-in">
      <!-- Header -->
      <div>
        <h1 class="text-2xl font-semibold text-white tracking-tight">Reportes</h1>
        <p class="text-sm text-[#555] mt-1">Genera y descarga reportes de almacenamiento</p>
      </div>

      <!-- Job Cards -->
      <div class="grid grid-cols-1 md:grid-cols-2 gap-5">
        <!-- Storage Report Job -->
        <div class="dark-card p-6">
          <div class="flex items-center gap-3 mb-5">
            <div class="w-10 h-10 rounded-xl bg-vault-500/10 flex items-center justify-center">
              <svg class="w-5 h-5 text-vault-400" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="1.5">
                <path stroke-linecap="round" stroke-linejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m0 12.75h7.5m-7.5 3H12M10.5 2.25H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z"/>
              </svg>
            </div>
            <div>
              <h3 class="text-[14px] font-semibold text-white">Reporte de Almacenamiento</h3>
              <p class="text-[12px] text-[#555]">Generar PDF vía iText</p>
            </div>
          </div>
          <button (click)="runStorageReport()"
                  [disabled]="reportRunning()"
                  class="w-full py-2.5 bg-vault-500/10 hover:bg-vault-500/15 text-vault-400 border border-vault-500/20 rounded-xl text-[13px] font-medium transition-all duration-200 disabled:opacity-40 active:scale-[0.98]">
            {{ reportRunning() ? 'Generando...' : 'Generar Reporte' }}
          </button>
        </div>

        <!-- Job Status Card -->
        <div class="dark-card p-6">
          <div class="flex items-center gap-3 mb-5">
            <div class="w-10 h-10 rounded-xl bg-blue-500/10 flex items-center justify-center">
              <svg class="w-5 h-5 text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="1.5">
                <path stroke-linecap="round" stroke-linejoin="round" d="M3.75 13.5l10.5-11.25L12 10.5h8.25L9.75 21.75 12 13.5H3.75z"/>
              </svg>
            </div>
            <div>
              <h3 class="text-[14px] font-semibold text-white">Estado en Vivo</h3>
              <p class="text-[12px] text-[#555]">Actualizaciones SSE</p>
            </div>
          </div>
          @if (lastJobStatus()) {
            <div class="px-3 py-2.5 bg-[#111] border border-[#1a1a1a] rounded-xl">
              <p class="text-[13px] font-medium text-white">{{ lastJobStatus()!.job }}</p>
              <p class="text-[11px] font-mono text-[#555] mt-0.5">{{ lastJobStatus()!.status }}</p>
            </div>
          } @else {
            <div class="px-3 py-2.5 bg-[#111] border border-[#1a1a1a] rounded-xl">
              <p class="text-[13px] text-[#555]">Sin trabajos recientes</p>
            </div>
          }
        </div>
      </div>

      <!-- Reports Table -->
      <div class="dark-card-static overflow-x-auto">
        <div class="px-6 py-5 border-b border-[#1a1a1a]">
          <h2 class="text-[15px] font-semibold text-white">Reportes Generados</h2>
          <p class="text-[12px] text-[#555] mt-0.5">Descarga reportes de almacenamiento anteriores</p>
        </div>
        @if (reports().length === 0) {
          <div class="py-16 text-center">
            <div class="w-12 h-12 mx-auto rounded-2xl bg-[#111] flex items-center justify-center mb-4">
              <svg class="w-6 h-6 text-[#333]" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="1.5">
                <path stroke-linecap="round" stroke-linejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m2.25 0H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z"/>
              </svg>
            </div>
            <p class="text-sm text-[#555] font-medium">Aún no hay reportes</p>
            <p class="text-xs text-[#333] mt-1">Genera tu primer reporte de almacenamiento</p>
          </div>
        } @else {
          <table class="w-full">
            <thead>
              <tr class="border-b border-[#1a1a1a]">
                <th class="text-left px-6 py-3.5 text-[11px] font-semibold text-[#444] uppercase tracking-wider">Fecha</th>
                <th class="text-left px-6 py-3.5 text-[11px] font-semibold text-[#444] uppercase tracking-wider">Archivos</th>
                <th class="text-left px-6 py-3.5 text-[11px] font-semibold text-[#444] uppercase tracking-wider">Tamaño</th>
                <th class="text-right px-6 py-3.5 text-[11px] font-semibold text-[#444] uppercase tracking-wider">Acciones</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-[#111]">
              @for (report of reports(); track report.id) {
                <tr class="hover:bg-[#111] transition-colors duration-150 group">
                  <td class="px-6 py-4 text-[13px] text-[#888]">{{ formatDate(report.generatedAt) }}</td>
                  <td class="px-6 py-4 text-[13px] text-[#666]">{{ report.totalFiles }}</td>
                  <td class="px-6 py-4 text-[13px] text-[#666]">{{ formatSize(report.totalBytes) }}</td>
                  <td class="px-6 py-4 text-right">
                    <div class="flex items-center justify-end gap-1">
                      <button (click)="previewReport(report.id)"
                              class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[12px] font-medium text-blue-400 hover:bg-blue-500/10 border border-transparent hover:border-blue-500/20 transition-all duration-150">
                        <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="1.5">
                          <path stroke-linecap="round" stroke-linejoin="round" d="M2.036 12.322a1.012 1.012 0 010-.639C3.423 7.51 7.36 4.5 12 4.5c4.64 0 8.577 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.64 0-8.577-3.007-9.963-7.178z"/>
                          <path stroke-linecap="round" stroke-linejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"/>
                        </svg>
                        Previsualizar
                      </button>
                      <button (click)="downloadReport(report.id)"
                              class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[12px] font-medium text-vault-400 hover:bg-vault-500/10 border border-transparent hover:border-vault-500/20 transition-all duration-150">
                        <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="1.5">
                          <path stroke-linecap="round" stroke-linejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5M16.5 12L12 16.5m0 0L7.5 12m4.5 4.5V3"/>
                        </svg>
                        Descargar
                      </button>
                    </div>
                  </td>
                </tr>
              }
            </tbody>
          </table>
        }
      </div>
    </div>

    <!-- Report Preview Modal -->
    @if (previewReportUrl()) {
      <div class="fixed inset-0 z-50 flex items-center justify-center p-4" (click)="closePreview()">
        <!-- Backdrop -->
        <div class="absolute inset-0 bg-black/70 backdrop-blur-sm"></div>
        <!-- Modal -->
        <div class="relative w-full max-w-4xl h-[85vh] bg-[#0a0a0a] border border-[#252525] rounded-2xl shadow-2xl flex flex-col animate-fade-in overflow-hidden"
             (click)="$event.stopPropagation()">
          <!-- Header -->
          <div class="px-6 py-4 border-b border-[#1a1a1a] flex items-center justify-between shrink-0">
            <h2 class="text-[15px] font-semibold text-white">Previsualización del Reporte</h2>
            <button (click)="closePreview()"
                    class="p-1.5 rounded-lg text-[#555] hover:text-white hover:bg-[#1a1a1a] transition-all">
              <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="1.5">
                <path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12"/>
              </svg>
            </button>
          </div>
          <!-- PDF viewer -->
          <div class="flex-1">
            <app-file-preview
              [blobUrl]="previewReportUrl()"
              contentType="application/pdf" />
          </div>
        </div>
      </div>
    }
  `,
})
export class BatchJobsComponent implements OnInit {
  reports = signal<StorageReport[]>([]);
  reportRunning = signal(false);
  lastJobStatus = signal<JobStatus | null>(null);
  previewReportUrl = signal<string | null>(null);

  private readonly batchService = inject(BatchService);
  private readonly sseService = inject(SSEService);

  ngOnInit(): void {
    this.loadReports();
  }

  loadReports(): void {
    this.batchService.listReports().subscribe((r) => this.reports.set(r));
  }


  runStorageReport(): void {
    this.reportRunning.set(true);
    this.batchService.runStorageReport().subscribe({
      next: (status) => {
        this.lastJobStatus.set(status);
        this.reportRunning.set(false);
        this.loadReports();
      },
      error: () => this.reportRunning.set(false),
    });
  }

  downloadReport(reportId: string): void {
    this.batchService.downloadReport(reportId).subscribe((blob) => {
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `report-${reportId}.pdf`;
      a.click();
      URL.revokeObjectURL(url);
    });
  }

  previewReport(reportId: string): void {
    this.closePreview();
    this.batchService.downloadReport(reportId).subscribe((blob) => {
      this.previewReportUrl.set(URL.createObjectURL(blob));
    });
  }

  closePreview(): void {
    const url = this.previewReportUrl();
    if (url) {
      URL.revokeObjectURL(url);
      this.previewReportUrl.set(null);
    }
  }

  formatDate(date: string): string {
    return new Date(date).toLocaleDateString('es-ES', {
      month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit',
    });
  }

  formatSize(bytes: number): string {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
  }
}
