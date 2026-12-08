import { Routes } from '@angular/router';
import { adminGuard, authGuard } from './core/auth.guard';
import { AdminComponent } from './features/admin/admin.component';
import { LoginComponent } from './features/auth/login.component';
import { MapComponent } from './features/map/map.component';
import { ReportComponent } from './features/report/report.component';

export const routes: Routes = [
  { path: '', component: MapComponent },
  { path: 'login', component: LoginComponent },
  { path: 'raporteaza', component: ReportComponent, canActivate: [authGuard] },
  { path: 'admin', component: AdminComponent, canActivate: [adminGuard] },
  { path: '**', redirectTo: '' },
];