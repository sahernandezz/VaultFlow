import { Routes } from '@angular/router';
import { authGuard } from './shared/guards/auth.guard';
import { rootGuard } from './shared/guards/root.guard';
import { ShellLayoutComponent } from './layout/shell-layout.component';

export const routes: Routes = [
  {
    path: 'login',
    loadComponent: () => import('./auth/login.component').then((m) => m.LoginComponent),
  },
  {
    path: '',
    component: ShellLayoutComponent,
    canActivate: [authGuard],
    children: [
      {
        path: 'files',
        loadChildren: () => import('./features/files/files.routes').then((m) => m.FILE_ROUTES),
      },
      {
        path: 'reportes',
        canActivate: [rootGuard],
        loadChildren: () => import('./features/batch/batch.routes').then((m) => m.BATCH_ROUTES),
      },
      {
        path: 'admin',
        canActivate: [rootGuard],
        loadChildren: () => import('./features/admin/admin.routes').then((m) => m.ADMIN_ROUTES),
      },
      {
        path: 'quarantine',
        canActivate: [rootGuard],
        loadChildren: () => import('./features/quarantine/quarantine.routes').then((m) => m.QUARANTINE_ROUTES),
      },
      {
        path: 'dashboard',
        loadChildren: () => import('./features/dashboard/dashboard.routes').then((m) => m.DASHBOARD_ROUTES),
      },
      {
        path: 'trash',
        loadChildren: () => import('./features/trash/trash.routes').then((m) => m.TRASH_ROUTES),
      },
      {
        path: 'shared',
        loadChildren: () => import('./features/shared/shared.routes').then((m) => m.SHARED_ROUTES),
      },
      {
        path: 'profile',
        loadChildren: () => import('./features/profile/profile.routes').then((m) => m.PROFILE_ROUTES),
      },
      { path: '', redirectTo: 'files', pathMatch: 'full' },
    ],
  },
  { path: '**', redirectTo: 'login' },
];
