import { Component, inject } from '@angular/core';
import { ToastService } from '../services/toast.service';

@Component({
  selector: 'app-toast',
  standalone: true,
  template: `
    <div class="fixed bottom-6 right-6 z-[100] flex flex-col-reverse gap-3 pointer-events-none">
      @for (toast of toastService.toasts(); track toast.id) {
        <div class="pointer-events-auto flex items-center gap-3 px-4 py-3 rounded-xl border shadow-2xl backdrop-blur-xl min-w-[320px] max-w-[420px] transition-all duration-300"
             [class]="getClasses(toast.type)"
             [class.opacity-0]="toast.removing"
             [class.translate-x-8]="toast.removing"
             [class.animate-slide-in-right]="!toast.removing">
          <div class="w-8 h-8 rounded-lg flex items-center justify-center shrink-0"
               [class]="getIconBg(toast.type)">
            @if (toast.type === 'success') {
              <svg class="w-4 h-4 text-emerald-400" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="2">
                <path stroke-linecap="round" stroke-linejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/>
              </svg>
            } @else if (toast.type === 'error') {
              <svg class="w-4 h-4 text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="2">
                <path stroke-linecap="round" stroke-linejoin="round" d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z"/>
              </svg>
            } @else if (toast.type === 'warning') {
              <svg class="w-4 h-4 text-amber-400" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="2">
                <path stroke-linecap="round" stroke-linejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z"/>
              </svg>
            } @else {
              <svg class="w-4 h-4 text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="2">
                <path stroke-linecap="round" stroke-linejoin="round" d="M11.25 11.25l.041-.02a.75.75 0 011.063.852l-.708 2.836a.75.75 0 001.063.853l.041-.021M21 12a9 9 0 11-18 0 9 9 0 0118 0zm-9-3.75h.008v.008H12V8.25z"/>
              </svg>
            }
          </div>
          <p class="text-[13px] font-medium text-white flex-1">{{ toast.message }}</p>
          <button (click)="toastService.startRemove(toast.id)"
                  class="p-1 rounded-lg text-[#555] hover:text-white hover:bg-white/5 transition-all shrink-0">
            <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="2">
              <path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12"/>
            </svg>
          </button>
        </div>
      }
    </div>
  `,
})
export class ToastComponent {
  readonly toastService = inject(ToastService);

  getClasses(type: string): string {
    switch (type) {
      case 'success': return 'bg-[#0a0a0a]/95 border-emerald-500/20';
      case 'error': return 'bg-[#0a0a0a]/95 border-red-500/20';
      case 'warning': return 'bg-[#0a0a0a]/95 border-amber-500/20';
      default: return 'bg-[#0a0a0a]/95 border-blue-500/20';
    }
  }

  getIconBg(type: string): string {
    switch (type) {
      case 'success': return 'bg-emerald-500/10';
      case 'error': return 'bg-red-500/10';
      case 'warning': return 'bg-amber-500/10';
      default: return 'bg-blue-500/10';
    }
  }
}

