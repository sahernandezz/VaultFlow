import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../shared/services/auth.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [FormsModule],
  template: `
    <div class="min-h-screen flex items-center justify-center relative overflow-hidden bg-black">

      <!-- Ambient glow orbs -->
      <div class="absolute top-1/4 -left-32 w-[500px] h-[500px] bg-vault-600/15 rounded-full blur-[160px]"></div>
      <div class="absolute bottom-1/4 -right-32 w-[500px] h-[500px] bg-vault-500/10 rounded-full blur-[160px]"></div>
      <div class="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[700px] h-[700px] bg-vault-700/5 rounded-full blur-[200px]"></div>

      <div class="w-full max-w-[400px] mx-4 relative z-10 animate-fade-in">
        <!-- Logo -->
        <div class="text-center mb-10">
          <div class="inline-flex items-center justify-center w-14 h-14 rounded-2xl mb-5 btn-primary">
            <svg class="w-7 h-7 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"
                    d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"/>
            </svg>
          </div>
          <h1 class="text-3xl font-semibold text-white tracking-tight">
            Vault<span class="text-vault-400">Flow</span>
          </h1>
          <p class="text-sm text-[#555] mt-2 font-light">Gestión segura de archivos</p>
        </div>

        <!-- Card -->
        <div class="rounded-2xl p-8 bg-[#0a0a0a]/80 border border-[#1a1a1a] backdrop-blur-[40px]">

          <h2 class="text-xl font-semibold text-white mb-1.5">
            {{ isRegister() ? 'Crear Cuenta' : 'Bienvenido de vuelta' }}
          </h2>
          <p class="text-sm text-[#555] mb-7">
            {{ isRegister() ? 'Comienza a gestionar tus archivos de forma segura' : 'Inicia sesión en tu cuenta' }}
          </p>

          <form (ngSubmit)="submit()" class="space-y-4">
            <div>
              <label class="block text-xs font-medium text-[#555] mb-1.5 uppercase tracking-wider">Usuario</label>
              <input type="text" [(ngModel)]="username" name="username" required
                     class="w-full px-4 py-3 rounded-xl text-sm text-white placeholder:text-[#444] outline-none transition-all duration-200 bg-[#111] border border-[#222] focus:border-vault-500/50 focus:ring-2 focus:ring-vault-600/20"
                     placeholder="Ingresa tu usuario" />
            </div>

            @if (isRegister()) {
              <div>
                <label class="block text-xs font-medium text-[#555] mb-1.5 uppercase tracking-wider">Correo Electrónico</label>
                <input type="email" [(ngModel)]="email" name="email" required
                       class="w-full px-4 py-3 rounded-xl text-sm text-white placeholder:text-[#444] outline-none transition-all duration-200 bg-[#111] border border-[#222] focus:border-vault-500/50 focus:ring-2 focus:ring-vault-600/20"
                       placeholder="Ingresa tu correo" />
              </div>
            }

            <div>
              <label class="block text-xs font-medium text-[#555] mb-1.5 uppercase tracking-wider">Contraseña</label>
              <input type="password" [(ngModel)]="password" name="password" required
                     class="w-full px-4 py-3 rounded-xl text-sm text-white placeholder:text-[#444] outline-none transition-all duration-200 bg-[#111] border border-[#222] focus:border-vault-500/50 focus:ring-2 focus:ring-vault-600/20"
                     placeholder="Ingresa tu contraseña" />
            </div>

            <button type="submit"
                    class="w-full py-3 mt-2 text-white text-sm font-medium rounded-xl transition-all duration-200 active:scale-[0.98] btn-primary hover:glow-purple">
              {{ isRegister() ? 'Crear Cuenta' : 'Iniciar Sesión' }}
            </button>
          </form>

          @if (error()) {
            <div class="mt-4 p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-sm text-center">
              {{ error() }}
            </div>
          }

          <div class="mt-6 text-center">
            <button (click)="toggleMode()"
                    class="text-sm text-[#555] hover:text-vault-400 transition-colors duration-200">
              {{ isRegister() ? '¿Ya tienes cuenta? Inicia sesión' : '¿No tienes cuenta? Crea una' }}
            </button>
          </div>
        </div>

        <p class="text-center text-xs text-[#333] mt-8">Protegido con cifrado de nivel empresarial</p>
      </div>
    </div>
  `,
})
export class LoginComponent {
  username = '';
  password = '';
  email = '';
  isRegister = signal(false);
  error = signal<string | null>(null);

  private readonly authService = inject(AuthService);

  toggleMode(): void {
    this.isRegister.update((v) => !v);
    this.error.set(null);
  }

  submit(): void {
    this.error.set(null);
    if (this.isRegister()) {
      this.authService.register({
        username: this.username,
        email: this.email,
        password: this.password,
      }).subscribe((err) => { if (err) this.error.set(err); });
    } else {
      this.authService.login({
        username: this.username,
        password: this.password,
      }).subscribe((err) => { if (err) this.error.set(err); });
    }
  }
}
