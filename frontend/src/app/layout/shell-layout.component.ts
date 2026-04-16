import { Component, OnInit, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { SidebarComponent } from './sidebar.component';
import { NavbarComponent } from './navbar.component';
import { SSEService } from '../shared/services/sse.service';

@Component({
  selector: 'app-shell-layout',
  standalone: true,
  imports: [RouterOutlet, SidebarComponent, NavbarComponent],
  template: `
    <app-sidebar />
    <app-navbar />
    <main class="lg:ml-[260px] mt-14 p-4 lg:p-8 min-h-[calc(100vh-3.5rem)] bg-black">
      <router-outlet />
    </main>
  `,
})
export class ShellLayoutComponent implements OnInit {
  private readonly sseService = inject(SSEService);

  ngOnInit(): void {
    this.sseService.connect();
  }
}
