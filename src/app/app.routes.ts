import { Routes } from '@angular/router';
import { adminGuard, authGuard, guestGuard, onboardedGuard } from './core/guards';

export const routes: Routes = [
  { path: 'login', canActivate: [guestGuard], loadComponent: () => import('./pages/auth/login').then((m) => m.Login), title: 'Aureus' },
  { path: 'register', canActivate: [guestGuard], loadComponent: () => import('./pages/auth/register').then((m) => m.Register), title: 'Aureus' },
  {
    path: 'onboarding',
    canActivate: [authGuard],
    loadComponent: () => import('./pages/onboarding/onboarding').then((m) => m.Onboarding),
    title: 'Aureus',
  },
  {
    path: '',
    canActivate: [authGuard],
    loadComponent: () => import('./layout/shell').then((m) => m.Shell),
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
      {
        path: 'dashboard',
        canActivate: [onboardedGuard],
        loadComponent: () => import('./pages/dashboard/dashboard').then((m) => m.Dashboard),
        title: 'Aureus · Dashboard',
      },
      {
        path: 'transactions',
        canActivate: [onboardedGuard],
        loadComponent: () => import('./pages/transactions/transactions').then((m) => m.Transactions),
        title: 'Aureus · Movimientos',
      },
      { path: 'imports', loadComponent: () => import('./pages/imports/imports').then((m) => m.Imports), title: 'Aureus · Import' },
      { path: 'settings', loadComponent: () => import('./pages/settings/settings').then((m) => m.Settings), title: 'Aureus · Settings' },
      {
        path: 'admin',
        canActivate: [adminGuard],
        loadComponent: () => import('./pages/admin/admin').then((m) => m.Admin),
        title: 'Aureus · Admin',
      },
    ],
  },
  { path: '**', redirectTo: '' },
];
