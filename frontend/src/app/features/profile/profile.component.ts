import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { UserService } from './user.service';
import { UserProfile } from '../../shared/models';

@Component({
  selector: 'app-profile',
  standalone: true,
  imports: [FormsModule],
  template: `
    <div class="animate-fade-in max-w-2xl">
      <h1 class="text-2xl font-semibold text-white tracking-tight mb-8">Mi Perfil</h1>

      @if (profile(); as p) {
        <!-- Avatar & Info -->
        <div class="dark-card-static p-6 mb-6">
          <div class="flex items-center gap-5">
            <div class="w-20 h-20 rounded-2xl bg-gradient-to-br from-vault-500 to-vault-700 flex items-center justify-center text-white text-3xl font-bold shrink-0">
              {{ p.username.charAt(0).toUpperCase() }}
            </div>
            <div>
              <h2 class="text-xl font-semibold text-white">{{ p.username }}</h2>
              <p class="text-[13px] text-[#666] mt-0.5">{{ p.email }}</p>
              <div class="flex items-center gap-2 mt-2">
                <span class="px-2 py-0.5 rounded-lg text-[11px] font-semibold uppercase tracking-wider"
                      [class]="p.role === 'ROOT' ? 'text-amber-400 bg-amber-500/10 border border-amber-500/20' : 'text-vault-400 bg-vault-500/10 border border-vault-500/20'">
                  {{ p.role }}
                </span>
                <span class="text-[11px] text-[#444]">Miembro desde {{ formatDate(p.createdAt) }}</span>
              </div>
            </div>
          </div>
        </div>

        <!-- Edit Email -->
        <div class="dark-card-static p-6 mb-6">
          <h3 class="text-[14px] font-semibold text-white mb-4">Correo Electrónico</h3>
          <div class="flex items-end gap-3">
            <div class="flex-1">
              <label class="text-[11px] text-[#444] uppercase tracking-wider mb-1.5 block">Correo</label>
              <input type="email"
                     [(ngModel)]="editEmail"
                     class="w-full px-4 py-2.5 rounded-xl text-[13px] text-white bg-[#0a0a0a] border border-[#1e1e1e] outline-none focus:border-vault-500/40 placeholder-[#444]" />
            </div>
            <button (click)="saveEmail()"
                    [disabled]="emailSaving()"
                    class="px-5 py-2.5 rounded-xl text-[13px] font-medium text-white btn-primary disabled:opacity-50 shrink-0">
              {{ emailSaving() ? 'Guardando...' : 'Guardar' }}
            </button>
          </div>
          @if (emailMsg()) {
            <p class="mt-2 text-[12px]"
               [class]="emailMsg()!.startsWith('Error') ? 'text-red-400' : 'text-emerald-400'">
              {{ emailMsg() }}
            </p>
          }
        </div>

        <!-- Change Password -->
        <div class="dark-card-static p-6">
          <h3 class="text-[14px] font-semibold text-white mb-4">Cambiar Contraseña</h3>
          <div class="space-y-3">
            <div>
              <label class="text-[11px] text-[#444] uppercase tracking-wider mb-1.5 block">Contraseña Actual</label>
              <input type="password"
                     [(ngModel)]="currentPassword"
                     placeholder="Ingresa tu contraseña actual"
                     class="w-full px-4 py-2.5 rounded-xl text-[13px] text-white bg-[#0a0a0a] border border-[#1e1e1e] outline-none focus:border-vault-500/40 placeholder-[#444]" />
            </div>
            <div>
              <label class="text-[11px] text-[#444] uppercase tracking-wider mb-1.5 block">Nueva Contraseña</label>
              <input type="password"
                     [(ngModel)]="newPassword"
                     placeholder="Ingresa nueva contraseña (mín. 6 caracteres)"
                     class="w-full px-4 py-2.5 rounded-xl text-[13px] text-white bg-[#0a0a0a] border border-[#1e1e1e] outline-none focus:border-vault-500/40 placeholder-[#444]" />
            </div>
            <div>
              <label class="text-[11px] text-[#444] uppercase tracking-wider mb-1.5 block">Confirmar Contraseña</label>
              <input type="password"
                     [(ngModel)]="confirmPassword"
                     placeholder="Confirma la nueva contraseña"
                     class="w-full px-4 py-2.5 rounded-xl text-[13px] text-white bg-[#0a0a0a] border border-[#1e1e1e] outline-none focus:border-vault-500/40 placeholder-[#444]" />
            </div>
          </div>
          <div class="flex items-center gap-3 mt-4">
            <button (click)="changePassword()"
                    [disabled]="pwSaving()"
                    class="px-5 py-2.5 rounded-xl text-[13px] font-medium text-white btn-primary disabled:opacity-50">
              {{ pwSaving() ? 'Cambiando...' : 'Cambiar Contraseña' }}
            </button>
            @if (pwMsg()) {
              <p class="text-[12px]"
                 [class]="pwMsg()!.startsWith('Error') ? 'text-red-400' : 'text-emerald-400'">
                {{ pwMsg() }}
              </p>
            }
          </div>
        </div>
      } @else {
        <div class="text-center py-20">
          <div class="w-8 h-8 mx-auto border-2 border-vault-500 border-t-transparent rounded-full animate-spin"></div>
        </div>
      }
    </div>
  `,
})
export class ProfileComponent implements OnInit {
  profile = signal<UserProfile | null>(null);
  editEmail = '';
  currentPassword = '';
  newPassword = '';
  confirmPassword = '';
  emailSaving = signal(false);
  emailMsg = signal<string | null>(null);
  pwSaving = signal(false);
  pwMsg = signal<string | null>(null);

  private readonly userService = inject(UserService);

  ngOnInit(): void {
    this.userService.getMyProfile().subscribe(p => {
      this.profile.set(p);
      this.editEmail = p.email;
    });
  }

  saveEmail(): void {
    if (!this.editEmail.trim()) return;
    this.emailSaving.set(true);
    this.emailMsg.set(null);
    this.userService.updateEmail(this.editEmail.trim()).subscribe({
      next: (p) => {
        this.profile.set(p);
        this.emailSaving.set(false);
        this.emailMsg.set('Correo actualizado correctamente');
      },
      error: (err) => {
        this.emailSaving.set(false);
        this.emailMsg.set('Error: ' + (err.error?.error || 'No se pudo actualizar el correo'));
      },
    });
  }

  changePassword(): void {
    this.pwMsg.set(null);
    if (!this.currentPassword || !this.newPassword) {
      this.pwMsg.set('Error: Todos los campos son obligatorios');
      return;
    }
    if (this.newPassword !== this.confirmPassword) {
      this.pwMsg.set('Error: Las contraseñas no coinciden');
      return;
    }
    if (this.newPassword.length < 6) {
      this.pwMsg.set('Error: La contraseña debe tener al menos 6 caracteres');
      return;
    }
    this.pwSaving.set(true);
    this.userService.changePassword(this.currentPassword, this.newPassword).subscribe({
      next: () => {
        this.pwSaving.set(false);
        this.pwMsg.set('Contraseña cambiada correctamente');
        this.currentPassword = '';
        this.newPassword = '';
        this.confirmPassword = '';
      },
      error: (err) => {
        this.pwSaving.set(false);
        this.pwMsg.set('Error: ' + (err.error?.error || 'No se pudo cambiar la contraseña'));
      },
    });
  }

  formatDate(date: string): string {
    if (!date) return '';
    return new Date(date).toLocaleDateString('es-ES', {
      year: 'numeric', month: 'long', day: 'numeric',
    });
  }
}
