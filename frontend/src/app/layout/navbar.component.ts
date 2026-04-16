import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { SSEService } from '../shared/services/sse.service';
import { AuthService } from '../shared/services/auth.service';
import { SearchService } from '../shared/services/search.service';
import { SidebarService } from './sidebar.service';

@Component({
  selector: 'app-navbar',
  standalone: true,
  imports: [FormsModule],
  template: `
    <header class="fixed top-0 left-0 lg:left-[260px] right-0 h-14 z-30 flex items-center justify-between px-4 lg:px-6 bg-black/80 backdrop-blur-xl border-b border-[#1a1a1a]">

      <!-- Hamburger (mobile only) -->
      <button (click)="sidebarService.toggle()"
              class="p-2 rounded-xl hover:bg-[#1a1a1a] transition-all duration-150 lg:hidden shrink-0 mr-2">
        <svg class="w-5 h-5 text-[#888]" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="1.5">
          <path stroke-linecap="round" stroke-linejoin="round" d="M3.75 6.75h16.5M3.75 12h16.5m-16.5 5.25h16.5"/>
        </svg>
      </button>

      <!-- Search Bar -->
      <div class="flex-1 max-w-xl">
        <div class="relative">
          <svg class="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#444]" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="1.5">
            <path stroke-linecap="round" stroke-linejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z"/>
          </svg>
          <input type="text"
                 [ngModel]="searchService.query()"
                 (ngModelChange)="onSearch($event)"
                 placeholder="Buscar archivos..."
                 class="w-full pl-10 pr-4 py-2 rounded-xl text-[13px] text-white placeholder:text-[#444] bg-[#111] border border-[#1a1a1a] outline-none transition-all duration-200 focus:border-[#333] focus:bg-[#0f0f0f]" />
        </div>
      </div>

      <div class="flex items-center gap-2 ml-4">
        <!-- Notification bell -->
        <button (click)="toggleNotifications()"
                class="relative p-2 rounded-xl hover:bg-[#1a1a1a] transition-all duration-150">
          <svg class="w-[18px] h-[18px] text-[#666]" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="1.5">
            <path stroke-linecap="round" stroke-linejoin="round"
                  d="M14.857 17.082a23.848 23.848 0 005.454-1.31A8.967 8.967 0 0118 9.75v-.7V9A6 6 0 006 9v.75a8.967 8.967 0 01-2.312 6.022c1.733.64 3.56 1.085 5.455 1.31m5.714 0a24.255 24.255 0 01-5.714 0m5.714 0a3 3 0 11-5.714 0"/>
          </svg>
          @if (unreadCount() > 0) {
            <span class="absolute top-1 right-1 flex h-4 w-4 items-center justify-center rounded-full text-[10px] font-semibold text-white bg-red-500">
              {{ unreadCount() > 9 ? '9+' : unreadCount() }}
            </span>
          }
        </button>

        <!-- Connection status pill -->
        <div class="flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium border"
             [class]="statusBadgeClass()">
          <span class="w-1.5 h-1.5 rounded-full"
                [class]="statusDotClass()"></span>
          {{ sseService.connectionStatus() === 'connected' ? 'En Vivo' : sseService.connectionStatus() }}
        </div>
      </div>
    </header>

    <!-- Notification Panel -->
    @if (showNotifications()) {
      <div class="fixed inset-0 z-40" (click)="showNotifications.set(false)"></div>
      <div class="fixed top-14 right-0 w-full sm:w-[380px] h-[calc(100vh-3.5rem)] z-50 bg-[#0a0a0a] border-l border-[#1a1a1a] animate-slide-in-right flex flex-col">
        <div class="px-5 py-4 border-b border-[#1a1a1a] flex items-center justify-between">
          <h3 class="text-[14px] font-semibold text-white">Notificaciones</h3>
          <button (click)="sseService.clearEvents(); showNotifications.set(false)"
                  class="text-[12px] text-[#555] hover:text-vault-400 transition-colors">Limpiar todo</button>
        </div>
        <div class="flex-1 overflow-y-auto">
          @for (event of sseService.events().slice().reverse(); track $index) {
            <div class="px-5 py-3.5 border-b border-[#111] hover:bg-[#111] transition-colors">
              <div class="flex items-start gap-3">
                <div class="w-8 h-8 rounded-lg flex items-center justify-center mt-0.5 shrink-0"
                     [class]="event.type === 'FILE_CLEAN' ? 'bg-emerald-500/10' : event.type === 'FILE_INFECTED' ? 'bg-red-500/10' : 'bg-blue-500/10'">
                  @if (event.type === 'FILE_CLEAN') {
                    <svg class="w-4 h-4 text-emerald-400" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="1.5">
                      <path stroke-linecap="round" stroke-linejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/>
                    </svg>
                  } @else if (event.type === 'FILE_INFECTED') {
                    <svg class="w-4 h-4 text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="1.5">
                      <path stroke-linecap="round" stroke-linejoin="round" d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z"/>
                    </svg>
                  } @else {
                    <svg class="w-4 h-4 text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="1.5">
                      <path stroke-linecap="round" stroke-linejoin="round" d="M3.75 13.5l10.5-11.25L12 10.5h8.25L9.75 21.75 12 13.5H3.75z"/>
                    </svg>
                  }
                </div>
                <div class="min-w-0">
                  <p class="text-[13px] font-medium text-white truncate">{{ event.fileName ?? event.type }}</p>
                  <p class="text-[11px] text-[#555] mt-0.5">{{ event.detail }}</p>
                  <p class="text-[10px] text-[#333] mt-1 font-mono">{{ event.timestamp }}</p>
                </div>
              </div>
            </div>
          } @empty {
            <div class="py-16 text-center">
              <svg class="w-8 h-8 mx-auto text-[#333] mb-3" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="1.5">
                <path stroke-linecap="round" stroke-linejoin="round" d="M14.857 17.082a23.848 23.848 0 005.454-1.31A8.967 8.967 0 0118 9.75v-.7V9A6 6 0 006 9v.75a8.967 8.967 0 01-2.312 6.022c1.733.64 3.56 1.085 5.455 1.31m5.714 0a24.255 24.255 0 01-5.714 0m5.714 0a3 3 0 11-5.714 0"/>
              </svg>
              <p class="text-[13px] text-[#555]">Sin notificaciones</p>
            </div>
          }
        </div>
      </div>
    }
  `,
})
export class NavbarComponent {
  showNotifications = signal(false);

  readonly sseService = inject(SSEService);
  private readonly authService = inject(AuthService);
  readonly searchService = inject(SearchService);
  private readonly router = inject(Router);
  readonly sidebarService = inject(SidebarService);

  onSearch(value: string): void {
    this.searchService.setQuery(value);
    if (value && !this.router.url.startsWith('/files')) {
      this.router.navigate(['/files']);
    }
  }

  greeting = computed(() => `Welcome, ${this.authService.username() ?? 'User'}`);
  unreadCount = computed(() => this.sseService.events().length);

  toggleNotifications(): void {
    this.showNotifications.update(v => !v);
  }

  statusBadgeClass = computed(() => {
    switch (this.sseService.connectionStatus()) {
      case 'connected':
        return 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20';
      case 'error':
        return 'bg-red-500/10 text-red-400 border-red-500/20';
      default:
        return 'bg-[#111] text-[#555] border-[#222]';
    }
  });

  statusDotClass = computed(() => {
    switch (this.sseService.connectionStatus()) {
      case 'connected':
        return 'bg-emerald-500';
      case 'error':
        return 'bg-red-500';
      default:
        return 'bg-gray-400';
    }
  });
}
