import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { AuthService } from '../shared/services/auth.service';
import { SSEService } from '../shared/services/sse.service';
import { FileService } from '../features/files/file.service';
import { SidebarService } from './sidebar.service';

@Component({
  selector: 'app-sidebar',
  standalone: true,
  imports: [RouterLink, RouterLinkActive],
  template: `
    <!-- Mobile overlay -->
    @if (sidebarService.open()) {
      <div class="fixed inset-0 bg-black/60 backdrop-blur-sm z-30 lg:hidden" (click)="sidebarService.close()"></div>
    }

    <aside class="fixed left-0 top-0 h-full w-[260px] flex flex-col z-40 bg-[#0a0a0a] border-r border-[#1a1a1a] transition-transform duration-300 lg:translate-x-0"
           [class.translate-x-0]="sidebarService.open()"
           [class.-translate-x-full]="!sidebarService.open()">

      <!-- Logo -->
      <div class="px-6 py-6">
        <div class="flex items-center gap-3">
          <div class="w-9 h-9 rounded-xl flex items-center justify-center btn-primary">
            <svg class="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"
                    d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"/>
            </svg>
          </div>
          <div>
            <h1 class="text-[17px] font-semibold tracking-tight text-white">
              Vault<span class="text-vault-400">Flow</span>
            </h1>
          </div>
        </div>
      </div>

      <!-- Navigation -->
      <nav class="flex-1 px-3 mt-2 space-y-0.5">
        <p class="px-3 mb-2 text-[11px] font-semibold text-[#444] uppercase tracking-wider">Principal</p>

        <a routerLink="/dashboard" routerLinkActive="!bg-vault-500/10 !text-vault-400 !font-medium"
           (click)="sidebarService.close()"
           class="flex items-center gap-3 px-3 py-2.5 rounded-xl text-[13px] text-[#666] hover:bg-[#111] hover:text-white transition-all duration-150 group">
          <svg class="w-[18px] h-[18px] text-[#555] group-hover:text-[#888]" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="1.5">
            <path stroke-linecap="round" stroke-linejoin="round"
                  d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6"/>
          </svg>
          Dashboard
        </a>

        <a routerLink="/files" routerLinkActive="!bg-vault-500/10 !text-vault-400 !font-medium"
           (click)="sidebarService.close()"
           class="flex items-center gap-3 px-3 py-2.5 rounded-xl text-[13px] text-[#666] hover:bg-[#111] hover:text-white transition-all duration-150 group">
          <svg class="w-[18px] h-[18px] text-[#555] group-hover:text-[#888]" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="1.5">
            <path stroke-linecap="round" stroke-linejoin="round"
                  d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z"/>
          </svg>
          Archivos
        </a>

        <a routerLink="/reportes" routerLinkActive="!bg-vault-500/10 !text-vault-400 !font-medium"
           (click)="sidebarService.close()"
           class="flex items-center gap-3 px-3 py-2.5 rounded-xl text-[13px] text-[#666] hover:bg-[#111] hover:text-white transition-all duration-150 group"
           [class.hidden]="!authService.isRoot()">
          <svg class="w-[18px] h-[18px] text-[#555] group-hover:text-[#888]" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="1.5">
            <path stroke-linecap="round" stroke-linejoin="round"
                  d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10"/>
          </svg>
          Reportes
        </a>

        <a routerLink="/shared" routerLinkActive="!bg-vault-500/10 !text-vault-400 !font-medium"
           (click)="sidebarService.close()"
           class="flex items-center gap-3 px-3 py-2.5 rounded-xl text-[13px] text-[#666] hover:bg-[#111] hover:text-white transition-all duration-150 group">
          <svg class="w-[18px] h-[18px] text-[#555] group-hover:text-[#888]" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="1.5">
            <path stroke-linecap="round" stroke-linejoin="round"
                  d="M7.217 10.907a2.25 2.25 0 100 2.186m0-2.186c.18.324.283.696.283 1.093s-.103.77-.283 1.093m0-2.186l9.566-5.314m-9.566 7.5l9.566 5.314m0 0a2.25 2.25 0 103.935 2.186 2.25 2.25 0 00-3.935-2.186zm0-12.814a2.25 2.25 0 103.933-2.185 2.25 2.25 0 00-3.933 2.185z"/>
          </svg>
          Compartidos conmigo
        </a>

        <a routerLink="/trash" routerLinkActive="!bg-vault-500/10 !text-vault-400 !font-medium"
           (click)="sidebarService.close()"
           class="flex items-center gap-3 px-3 py-2.5 rounded-xl text-[13px] text-[#666] hover:bg-[#111] hover:text-white transition-all duration-150 group">
          <svg class="w-[18px] h-[18px] text-[#555] group-hover:text-[#888]" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="1.5">
            <path stroke-linecap="round" stroke-linejoin="round"
                  d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 00-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 00-7.5 0"/>
          </svg>
          Papelera
        </a>

        @if (authService.isRoot()) {
          <p class="px-3 mb-2 mt-6 text-[11px] font-semibold text-[#444] uppercase tracking-wider">Administración</p>

          <a routerLink="/admin" routerLinkActive="!bg-vault-500/10 !text-vault-400 !font-medium"
             (click)="sidebarService.close()"
             class="flex items-center gap-3 px-3 py-2.5 rounded-xl text-[13px] text-[#666] hover:bg-[#111] hover:text-white transition-all duration-150 group">
            <svg class="w-[18px] h-[18px] text-[#555] group-hover:text-[#888]" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="1.5">
              <path stroke-linecap="round" stroke-linejoin="round"
                    d="M15 19.128a9.38 9.38 0 002.625.372 9.337 9.337 0 004.121-.952 4.125 4.125 0 00-7.533-2.493M15 19.128v-.003c0-1.113-.285-2.16-.786-3.07M15 19.128v.106A12.318 12.318 0 018.624 21c-2.331 0-4.512-.645-6.374-1.766l-.001-.109a6.375 6.375 0 0111.964-3.07M12 6.375a3.375 3.375 0 11-6.75 0 3.375 3.375 0 016.75 0zm8.25 2.25a2.625 2.625 0 11-5.25 0 2.625 2.625 0 015.25 0z"/>
            </svg>
            Gestión de Usuarios
          </a>

          <a routerLink="/quarantine" routerLinkActive="!bg-red-500/10 !text-red-400 !font-medium"
             (click)="sidebarService.close()"
             class="flex items-center gap-3 px-3 py-2.5 rounded-xl text-[13px] text-[#666] hover:bg-[#111] hover:text-white transition-all duration-150 group">
            <svg class="w-[18px] h-[18px] text-[#555] group-hover:text-[#888]" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="1.5">
              <path stroke-linecap="round" stroke-linejoin="round"
                    d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z"/>
            </svg>
            Cuarentena
          </a>
        }
      </nav>

      <!-- Storage Usage -->
      <div class="px-5 py-3">
        <div class="px-1">
          <div class="flex items-center justify-between mb-2">
            <span class="text-[11px] font-medium text-[#555]">Almacenamiento</span>
            <span class="text-[11px] text-[#444]">{{ formatSize(storageUsed()) }} de 1 GB</span>
          </div>
          <div class="w-full h-1.5 bg-[#1a1a1a] rounded-full overflow-hidden">
            <div class="h-full rounded-full transition-all duration-500"
                 style="background: linear-gradient(90deg, #7c3aed, #8b5cf6);"
                 [style.width.%]="storagePercent()"></div>
          </div>
        </div>
      </div>

      <!-- Connection Status -->
      <div class="px-5 py-2">
        <div class="flex items-center gap-2 px-3 py-2 rounded-lg bg-[#111] border border-[#1a1a1a]">
          <span class="relative flex h-2 w-2">
            @if (sseService.connectionStatus() === 'connected') {
              <span class="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span class="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
            } @else if (sseService.connectionStatus() === 'error') {
              <span class="relative inline-flex rounded-full h-2 w-2 bg-red-500"></span>
            } @else {
              <span class="relative inline-flex rounded-full h-2 w-2 bg-[#444]"></span>
            }
          </span>
          <span class="text-[11px] font-medium text-[#555]">
            {{ sseService.connectionStatus() === 'connected' ? 'En Vivo' : sseService.connectionStatus() }}
          </span>
        </div>
      </div>

      <!-- User -->
      <div class="px-3 py-4 border-t border-[#1a1a1a]">
        <div class="flex items-center gap-3 px-3">
          <a routerLink="/profile" class="flex items-center gap-3 flex-1 min-w-0 group cursor-pointer">
            <div class="w-8 h-8 rounded-full bg-gradient-to-br from-vault-500 to-vault-700 flex items-center justify-center text-white text-xs font-semibold shrink-0 group-hover:shadow-lg group-hover:shadow-vault-500/20 transition-shadow">
              {{ (authService.username() ?? 'U').charAt(0).toUpperCase() }}
            </div>
            <div class="min-w-0">
              <p class="text-[13px] font-medium text-white truncate group-hover:text-vault-400 transition-colors">{{ authService.username() }}</p>
              <p class="text-[11px] text-[#555]">{{ authService.role() }}</p>
            </div>
          </a>
          <button (click)="authService.logout()"
                  class="p-1.5 rounded-lg text-[#555] hover:text-white hover:bg-[#1a1a1a] transition-all duration-150">
            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="1.5">
              <path stroke-linecap="round" stroke-linejoin="round"
                    d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"/>
            </svg>
          </button>
        </div>
      </div>
    </aside>
  `,
})
export class SidebarComponent implements OnInit {
  storageUsed = signal(0);
  storagePercent = signal(0);
  private readonly QUOTA = 1_073_741_824; // 1 GB

  readonly authService = inject(AuthService);
  readonly sseService = inject(SSEService);
  private readonly fileService = inject(FileService);
  readonly sidebarService = inject(SidebarService);

  ngOnInit(): void {
    this.fileService.stats().subscribe(s => {
      this.storageUsed.set(s.totalBytes);
      this.storagePercent.set(Math.min(100, (s.totalBytes / this.QUOTA) * 100));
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
