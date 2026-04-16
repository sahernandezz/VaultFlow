import { Component, input } from '@angular/core';
import { ScanStatus } from '../../shared/models';

@Component({
  selector: 'app-scan-badge',
  standalone: true,
  template: `
    @if (status() !== 'PENDING') {
      <span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-semibold tracking-wide uppercase"
            [class]="badgeClass()">
        <span class="w-1.5 h-1.5 rounded-full" [class]="dotClass()"></span>
        {{ label() }}
      </span>
    }
  `,
})
export class ScanBadgeComponent {
  status = input.required<ScanStatus>();

  label(): string {
    switch (this.status()) {
      case 'CLEAN':    return 'Limpio';
      case 'INFECTED': return 'Amenaza';
      case 'SCANNING': return 'Escaneando';
      case 'PENDING':  return 'Pendiente';
      default:         return this.status();
    }
  }

  badgeClass(): string {
    switch (this.status()) {
      case 'CLEAN':    return 'bg-emerald-500/10 text-emerald-400';
      case 'INFECTED': return 'bg-red-500/10 text-red-400';
      case 'SCANNING': return 'bg-blue-500/10 text-blue-400';
      case 'PENDING':  return 'bg-amber-500/10 text-amber-400';
      default:         return 'bg-[#111] text-[#555]';
    }
  }

  dotClass(): string {
    switch (this.status()) {
      case 'CLEAN':    return 'bg-emerald-500';
      case 'INFECTED': return 'bg-red-500';
      case 'SCANNING': return 'bg-blue-500 animate-pulse';
      case 'PENDING':  return 'bg-amber-500 animate-pulse';
      default:         return 'bg-gray-400';
    }
  }
}
