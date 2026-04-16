import { Component, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { Location } from '@angular/common';
import { UserService } from './user.service';
import { UserProfile } from '../../shared/models';

@Component({
  selector: 'app-public-profile',
  standalone: true,
  template: `
    <div class="animate-fade-in max-w-2xl">
      <div class="flex items-center gap-2 mb-6">
        <button (click)="goBack()" class="text-[13px] text-[#555] hover:text-white transition-colors">← Volver</button>
      </div>

      @if (profile(); as p) {
        <div class="dark-card-static p-8">
          <div class="flex items-center gap-6">
            <div class="w-24 h-24 rounded-2xl bg-gradient-to-br from-vault-500 to-vault-700 flex items-center justify-center text-white text-4xl font-bold shrink-0 shadow-lg shadow-vault-500/20">
              {{ p.username.charAt(0).toUpperCase() }}
            </div>
            <div>
              <h1 class="text-2xl font-semibold text-white">{{ p.username }}</h1>
              <p class="text-[14px] text-[#666] mt-1">{{ p.email }}</p>
              <div class="flex items-center gap-3 mt-3">
                <span class="px-2.5 py-1 rounded-lg text-[11px] font-semibold uppercase tracking-wider"
                      [class]="p.role === 'ROOT' ? 'text-amber-400 bg-amber-500/10 border border-amber-500/20' : 'text-vault-400 bg-vault-500/10 border border-vault-500/20'">
                  {{ p.role }}
                </span>
                <span class="text-[12px] text-[#444]">
                  <svg class="w-3.5 h-3.5 inline mr-1 -mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="1.5">
                    <path stroke-linecap="round" stroke-linejoin="round" d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 012.25-2.25h13.5A2.25 2.25 0 0121 7.5v11.25m-18 0A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75m-18 0v-7.5A2.25 2.25 0 015.25 9h13.5A2.25 2.25 0 0121 11.25v7.5"/>
                  </svg>
                  Miembro desde {{ formatDate(p.createdAt) }}
                </span>
              </div>
            </div>
          </div>
        </div>
      } @else if (error()) {
        <div class="text-center py-20">
          <p class="text-[15px] text-red-400">Usuario no encontrado</p>
        </div>
      } @else {
        <div class="text-center py-20">
          <div class="w-8 h-8 mx-auto border-2 border-vault-500 border-t-transparent rounded-full animate-spin"></div>
        </div>
      }
    </div>
  `,
})
export class PublicProfileComponent implements OnInit {
  profile = signal<UserProfile | null>(null);
  error = signal(false);

  private readonly route = inject(ActivatedRoute);
  private readonly userService = inject(UserService);
  private readonly location = inject(Location);

  goBack(): void {
    this.location.back();
  }

  ngOnInit(): void {
    this.route.paramMap.subscribe(params => {
      const username = params.get('username');
      if (username) {
        this.userService.getPublicProfile(username).subscribe({
          next: p => this.profile.set(p),
          error: () => this.error.set(true),
        });
      }
    });
  }

  formatDate(date: string): string {
    if (!date) return '';
    return new Date(date).toLocaleDateString('es-ES', {
      year: 'numeric', month: 'long', day: 'numeric',
    });
  }
}
