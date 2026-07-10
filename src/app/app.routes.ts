import { Routes } from '@angular/router';
import { authGuard } from './core/auth/auth.guard';
import { LoginComponent } from './core/auth/login';
import { AppShellComponent } from './layout/app-shell';
import { DashboardComponent } from './features/dashboard/dashboard';
import { RawMaterialsComponent } from './features/raw-materials/raw-materials';

export const routes: Routes = [
  { path: 'login', component: LoginComponent },
  { path: '', component: AppShellComponent, canActivate: [authGuard], children: [
    { path: 'dashboard', component: DashboardComponent },
    { path: 'raw-materials', component: RawMaterialsComponent },
    { path: '', pathMatch: 'full', redirectTo: 'dashboard' }
  ]},
  { path: '**', redirectTo: '' }
];
