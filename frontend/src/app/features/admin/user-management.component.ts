import { Component, OnInit, inject, signal } from '@angular/core';
import { AdminService, AdminUser } from './admin.service';

@Component({
  selector: 'app-user-management',
  standalone: true,
  template: `
    <div class="space-y-8 max-w-6xl animate-fade-in">
      <!-- Header -->
      <div>
        <h1 class="text-2xl font-semibold text-white tracking-tight">Gestión de Usuarios</h1>
        <p class="text-sm text-[#555] mt-1">Administra roles y permisos de usuarios</p>
      </div>

      <!-- Stats -->
      <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div class="dark-card p-5">
          <p class="text-[12px] font-medium text-[#555]">Total Usuarios</p>
          <p class="text-3xl font-semibold text-white mt-1.5 tracking-tight">{{ users().length }}</p>
        </div>
        <div class="dark-card p-5">
          <p class="text-[12px] font-medium text-[#555]">Usuarios ROOT</p>
          <p class="text-3xl font-semibold text-vault-400 mt-1.5 tracking-tight">{{ adminCount() }}</p>
        </div>
        <div class="dark-card p-5">
          <p class="text-[12px] font-medium text-[#555]">Deshabilitados</p>
          <p class="text-3xl font-semibold text-red-400 mt-1.5 tracking-tight">{{ disabledCount() }}</p>
        </div>
      </div>

      <!-- Users Table -->
      <div class="dark-card-static overflow-x-auto">
        <div class="px-6 py-5 border-b border-[#1a1a1a]">
          <h2 class="text-[15px] font-semibold text-white">Todos los Usuarios</h2>
        </div>
        @if (users().length === 0) {
          <div class="py-16 text-center">
            <p class="text-sm text-[#555] font-medium">Cargando usuarios...</p>
          </div>
        } @else {
          <table class="w-full">
            <thead>
              <tr class="border-b border-[#1a1a1a]">
                <th class="text-left px-6 py-3.5 text-[11px] font-semibold text-[#444] uppercase tracking-wider">Usuario</th>
                <th class="text-left px-6 py-3.5 text-[11px] font-semibold text-[#444] uppercase tracking-wider">Email</th>
                <th class="text-left px-6 py-3.5 text-[11px] font-semibold text-[#444] uppercase tracking-wider">Rol</th>
                <th class="text-left px-6 py-3.5 text-[11px] font-semibold text-[#444] uppercase tracking-wider">Estado</th>
                <th class="text-left px-6 py-3.5 text-[11px] font-semibold text-[#444] uppercase tracking-wider">Registrado</th>
                <th class="text-right px-6 py-3.5 text-[11px] font-semibold text-[#444] uppercase tracking-wider">Acciones</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-[#111]">
              @for (user of users(); track user.id) {
                <tr class="hover:bg-[#111] transition-colors duration-150">
                  <td class="px-6 py-4">
                    <div class="flex items-center gap-3">
                      <div class="w-8 h-8 rounded-full flex items-center justify-center text-white text-xs font-semibold shrink-0"
                           [class]="user.role === 'ROOT' ? 'bg-gradient-to-br from-amber-500 to-orange-600' : 'bg-gradient-to-br from-[#444] to-[#666]'">
                        {{ user.username.charAt(0).toUpperCase() }}
                      </div>
                      <div>
                        <p class="text-[13px] font-medium text-white">{{ user.username }}</p>
                      </div>
                    </div>
                  </td>
                  <td class="px-6 py-4 text-[13px] text-[#666]">{{ user.email }}</td>
                  <td class="px-6 py-4">
                    @if (user.role === 'ROOT') {
                      <span class="text-[12px] font-medium px-2.5 py-1 rounded-full bg-amber-500/10 text-amber-400 border border-amber-500/20">
                        ROOT
                      </span>
                    } @else {
                      <select [value]="user.role"
                              (change)="onRoleChange(user, $any($event.target).value)"
                              class="px-2.5 py-1 rounded-lg text-[12px] bg-[#111] border border-[#1e1e1e] text-[#888] outline-none cursor-pointer">
                        <option value="USER">USER</option>
                      </select>
                    }
                  </td>
                  <td class="px-6 py-4">
                    @if (user.role === 'ROOT') {
                      <span class="text-[12px] font-medium px-2.5 py-1 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                        Activo
                      </span>
                    } @else {
                      <button (click)="toggleEnabled(user)"
                              class="text-[12px] font-medium px-2.5 py-1 rounded-full transition-all"
                              [class]="user.enabled
                                ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 hover:bg-emerald-500/20'
                                : 'bg-red-500/10 text-red-400 border border-red-500/20 hover:bg-red-500/20'">
                        {{ user.enabled ? 'Activo' : 'Deshabilitado' }}
                      </button>
                    }
                  </td>
                  <td class="px-6 py-4 text-[13px] text-[#555]">{{ formatDate(user.createdAt) }}</td>
                  <td class="px-6 py-4 text-right">
                    @if (user.role !== 'ROOT') {
                      <button (click)="toggleEnabled(user)"
                              class="px-3 py-1.5 rounded-lg text-[12px] font-medium transition-all"
                              [class]="user.enabled
                                ? 'text-red-400 bg-red-500/10 border border-red-500/20 hover:bg-red-500/15'
                                : 'text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 hover:bg-emerald-500/15'">
                        {{ user.enabled ? 'Deshabilitar' : 'Habilitar' }}
                      </button>
                    }
                  </td>
                </tr>
              }
            </tbody>
          </table>
        }
      </div>
    </div>
  `,
})
export class UserManagementComponent implements OnInit {
  users = signal<AdminUser[]>([]);

  private readonly adminService = inject(AdminService);

  adminCount = () => this.users().filter(u => u.role === 'ROOT').length;
  disabledCount = () => this.users().filter(u => !u.enabled).length;

  ngOnInit(): void {
    this.loadUsers();
  }

  loadUsers(): void {
    this.adminService.listUsers().subscribe(users => this.users.set(users));
  }

  onRoleChange(user: AdminUser, newRole: string): void {
    this.adminService.changeRole(user.id, newRole).subscribe({
      next: () => {
        this.users.update(users =>
          users.map(u => u.id === user.id ? { ...u, role: newRole } : u)
        );
      },
      error: (err) => console.error('Failed to change role', err),
    });
  }

  toggleEnabled(user: AdminUser): void {
    const newEnabled = !user.enabled;
    this.adminService.setEnabled(user.id, newEnabled).subscribe({
      next: () => {
        this.users.update(users =>
          users.map(u => u.id === user.id ? { ...u, enabled: newEnabled } : u)
        );
      },
      error: (err) => console.error('Failed to toggle enabled', err),
    });
  }

  formatDate(date: string): string {
    if (!date) return '—';
    return new Date(date).toLocaleDateString('es-ES', {
      month: 'short', day: 'numeric', year: 'numeric',
    });
  }
}

