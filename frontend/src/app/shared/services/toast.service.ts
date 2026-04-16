import { Injectable, signal } from '@angular/core';

export interface Toast {
  id: number;
  type: 'success' | 'error' | 'warning' | 'info';
  message: string;
  removing?: boolean;
}

@Injectable({ providedIn: 'root' })
export class ToastService {
  private nextId = 0;
  readonly toasts = signal<Toast[]>([]);

  success(message: string): void { this.add('success', message); }
  error(message: string): void { this.add('error', message); }
  warning(message: string): void { this.add('warning', message); }
  info(message: string): void { this.add('info', message); }

  private add(type: Toast['type'], message: string): void {
    const id = this.nextId++;
    this.toasts.update(t => [...t, { id, type, message }]);
    setTimeout(() => this.startRemove(id), 4000);
  }

  startRemove(id: number): void {
    this.toasts.update(t => t.map(toast => toast.id === id ? { ...toast, removing: true } : toast));
    setTimeout(() => this.remove(id), 300);
  }

  remove(id: number): void {
    this.toasts.update(t => t.filter(toast => toast.id !== id));
  }
}

