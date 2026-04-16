import { Component, input, output } from '@angular/core';
import { FileInfo } from '../../shared/models';

export interface CtxMenuState {
  file: FileInfo;
  x: number;
  y: number;
}

@Component({
  selector: 'app-context-menu',
  standalone: true,
  template: `
    <!-- Invisible backdrop to catch outside clicks -->
    <div class="fixed inset-0 z-40" (click)="close.emit()" (contextmenu)="$event.preventDefault(); close.emit()"></div>

    <!-- Menu -->
    <div class="fixed z-50 py-1.5 rounded-xl bg-[#161616]/80 border border-[#252525] shadow-2xl min-w-[180px] animate-fade-in backdrop-blur-xl"
         [style.left.px]="safeX()"
         [style.top.px]="safeY()"
         (click)="$event.stopPropagation()"
         (contextmenu)="$event.preventDefault()">

      <!-- File name header -->
      <div class="px-3 pb-1.5 mb-1 border-b border-[#1e1e1e]">
        <p class="text-[11px] text-[#555] truncate max-w-[200px]">{{ state().file.originalName }}</p>
      </div>

      <!-- Download -->
      @if (state().file.scanStatus === 'CLEAN') {
        <button (click)="download.emit(state().file); close.emit()"
                class="w-full flex items-center gap-2.5 px-3 py-2 text-[13px] text-[#ccc] hover:bg-[#1e1e1e] hover:text-white transition-colors duration-100 text-left">
          <svg class="w-4 h-4 shrink-0 text-vault-400" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="1.5">
            <path stroke-linecap="round" stroke-linejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5M16.5 12L12 16.5m0 0L7.5 12m4.5 4.5V3"/>
          </svg>
          Descargar
        </button>

        <!-- Share -->
        <button (click)="share.emit(state().file); close.emit()"
                class="w-full flex items-center gap-2.5 px-3 py-2 text-[13px] text-[#ccc] hover:bg-[#1e1e1e] hover:text-white transition-colors duration-100 text-left">
          <svg class="w-4 h-4 shrink-0 text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="1.5">
            <path stroke-linecap="round" stroke-linejoin="round" d="M7.217 10.907a2.25 2.25 0 100 2.186m0-2.186c.18.324.283.696.283 1.093s-.103.77-.283 1.093m0-2.186l9.566-5.314m-9.566 7.5l9.566 5.314m0 0a2.25 2.25 0 103.935 2.186 2.25 2.25 0 00-3.935-2.186zm0-12.814a2.25 2.25 0 103.933-2.185 2.25 2.25 0 00-3.933 2.185z"/>
          </svg>
          Compartir
        </button>
      } @else if (state().file.scanStatus === 'INFECTED') {
        <div class="flex items-center gap-2.5 px-3 py-2 text-[13px] text-red-400">
          <svg class="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="1.5">
            <path stroke-linecap="round" stroke-linejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z"/>
          </svg>
          Archivo infectado
        </div>
      } @else {
        <div class="flex items-center gap-2.5 px-3 py-2 text-[13px] text-amber-400">
          <svg class="w-4 h-4 shrink-0 animate-pulse" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="1.5">
            <path stroke-linecap="round" stroke-linejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z"/>
          </svg>
          Pendiente de escaneo
        </div>
      }

      <div class="border-t border-[#1e1e1e] my-1"></div>

      <!-- Move to Trash (only for CLEAN or INFECTED) -->
      @if (state().file.scanStatus === 'CLEAN' || state().file.scanStatus === 'INFECTED') {
        <button (click)="trash.emit(state().file); close.emit()"
                class="w-full flex items-center gap-2.5 px-3 py-2 text-[13px] text-red-400 hover:bg-red-500/10 transition-colors duration-100 text-left">
          <svg class="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="1.5">
            <path stroke-linecap="round" stroke-linejoin="round" d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 00-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 00-7.5 0"/>
          </svg>
          Mover a Papelera
        </button>
      }
    </div>
  `,
})
export class ContextMenuComponent {
  state = input.required<CtxMenuState>();

  download = output<FileInfo>();
  share    = output<FileInfo>();
  trash    = output<FileInfo>();
  close    = output<void>();

  /** Keep menu inside the viewport */
  safeX(): number {
    const menuW = 180;
    return this.state().x + menuW > window.innerWidth
      ? this.state().x - menuW
      : this.state().x;
  }

  safeY(): number {
    const menuH = 160;
    return this.state().y + menuH > window.innerHeight
      ? this.state().y - menuH
      : this.state().y;
  }
}
