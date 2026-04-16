import { Injectable, inject, signal, computed, OnDestroy, NgZone } from '@angular/core';
import { AuthService } from './auth.service';
import { SSEEvent } from '../models';

const STORAGE_KEY = 'vaultflow_notifications';

@Injectable({ providedIn: 'root' })
export class SSEService implements OnDestroy {
  private eventSource: EventSource | null = null;
  private readonly authService = inject(AuthService);
  private readonly ngZone = inject(NgZone);

  readonly events = signal<SSEEvent[]>(this.loadFromStorage());
  readonly connectionStatus = signal<'connected' | 'disconnected' | 'error'>('disconnected');

  readonly fileEvents = computed(() =>
    this.events().filter((e) => e.type === 'FILE_CLEAN' || e.type === 'FILE_INFECTED'),
  );

  readonly jobEvents = computed(() =>
    this.events().filter((e) => e.type === 'JOB_PROGRESS' || e.type === 'JOB_COMPLETE'),
  );

  readonly latestEvent = computed(() => {
    const all = this.events();
    return all.length > 0 ? all[all.length - 1] : null;
  });

  connect(): void {
    this.disconnect();

    const token = this.authService.token();
    if (!token) return;

    this.eventSource = new EventSource(`/api/notifications/stream?token=${token}`);

    this.eventSource.onopen = () => {
      this.ngZone.run(() => this.connectionStatus.set('connected'));
    };

    this.eventSource.addEventListener('FILE_CLEAN', (event: MessageEvent) => {
      this.ngZone.run(() => this.addEvent(JSON.parse(event.data)));
    });

    this.eventSource.addEventListener('FILE_INFECTED', (event: MessageEvent) => {
      this.ngZone.run(() => this.addEvent(JSON.parse(event.data)));
    });

    this.eventSource.addEventListener('JOB_PROGRESS', (event: MessageEvent) => {
      this.ngZone.run(() => this.addEvent(JSON.parse(event.data)));
    });

    this.eventSource.addEventListener('JOB_COMPLETE', (event: MessageEvent) => {
      this.ngZone.run(() => this.addEvent(JSON.parse(event.data)));
    });

    this.eventSource.onerror = () => {
      this.ngZone.run(() => this.connectionStatus.set('error'));
    };
  }

  disconnect(): void {
    this.eventSource?.close();
    this.eventSource = null;
    this.connectionStatus.set('disconnected');
  }

  clearEvents(): void {
    this.events.set([]);
    try { localStorage.removeItem(STORAGE_KEY); } catch {}
  }

  private addEvent(event: SSEEvent): void {
    this.events.update((prev) => {
      const updated = [...prev.slice(-100), event];
      this.saveToStorage(updated);
      return updated;
    });
  }

  private loadFromStorage(): SSEEvent[] {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  }

  private saveToStorage(events: SSEEvent[]): void {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(events)); } catch {}
  }

  ngOnDestroy(): void {
    this.disconnect();
  }
}
