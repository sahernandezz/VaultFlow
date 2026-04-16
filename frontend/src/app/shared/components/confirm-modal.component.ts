import { Component, input, output } from '@angular/core';

@Component({
  selector: 'app-confirm-modal',
  standalone: true,
  template: `
    <div class="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center animate-fade-in" (click)="cancel.emit()">
      <div class="bg-[#111]/95 backdrop-blur-xl border border-[#1e1e1e] rounded-2xl w-full max-w-md mx-4 shadow-2xl animate-slide-up"
           (click)="$event.stopPropagation()">
        <!-- Header -->
        <div class="px-6 pt-6 pb-2">
          <div class="flex items-center gap-3 mb-3">
            <div class="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
                 [class]="variant() === 'danger' ? 'bg-red-500/10' : 'bg-vault-500/10'">
              @if (variant() === 'danger') {
                <svg class="w-5 h-5 text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="1.5">
                  <path stroke-linecap="round" stroke-linejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z"/>
                </svg>
              } @else {
                <svg class="w-5 h-5 text-vault-400" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="1.5">
                  <path stroke-linecap="round" stroke-linejoin="round" d="M9.879 7.519c1.171-1.025 3.071-1.025 4.242 0 1.172 1.025 1.172 2.687 0 3.712-.203.179-.43.326-.67.442-.745.361-1.45.999-1.45 1.827v.75M21 12a9 9 0 11-18 0 9 9 0 0118 0zm-9 5.25h.008v.008H12v-.008z"/>
                </svg>
              }
            </div>
            <h3 class="text-[16px] font-semibold text-white">{{ title() }}</h3>
          </div>
          <p class="text-[13px] text-[#888] leading-relaxed">{{ message() }}</p>
        </div>

        <!-- Actions -->
        <div class="px-6 py-4 flex items-center justify-end gap-2">
          <button (click)="cancel.emit()"
                  class="px-4 py-2.5 rounded-xl text-[13px] font-medium text-[#888] hover:text-white hover:bg-[#1a1a1a] transition-all">
            Cancelar
          </button>
          <button (click)="confirm.emit()"
                  class="px-4 py-2.5 rounded-xl text-[13px] font-medium transition-all"
                  [class]="variant() === 'danger'
                    ? 'text-white bg-red-600 hover:bg-red-500'
                    : 'text-white btn-primary'">
            {{ confirmText() }}
          </button>
        </div>
      </div>
    </div>
  `,
})
export class ConfirmModalComponent {
  title = input('¿Estás seguro?');
  message = input('Esta acción no se puede deshacer.');
  confirmText = input('Confirmar');
  variant = input<'danger' | 'default'>('default');

  confirm = output<void>();
  cancel = output<void>();
}

