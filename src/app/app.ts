import { AsyncPipe } from '@angular/common';
import { Component, inject } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { FirebaseService } from './core/firebase.service';
import { arcgisOAuthEnabled, arcgisSignIn, arcgisSignOut, arcgisUser } from './core/arcgis-auth';

@Component({
  imports: [AsyncPipe, RouterOutlet, RouterLink, RouterLinkActive],
  selector: 'app-root',
  templateUrl: './app.html',
})
export class App {
  private router = inject(Router);
  readonly fb = inject(FirebaseService);

  // Login ArcGIS Online (OAuth) pentru Feature Service-urile private.
  readonly arcgisEnabled = arcgisOAuthEnabled();
  readonly arcgisUser = arcgisUser();
  arcgisError = '';

  async arcgisLogin() {
    this.arcgisError = '';
    try {
      // Redirect către ArcGIS Online; la revenire main.ts preia sesiunea și harta încarcă straturile private.
      await arcgisSignIn();
      window.location.reload();
    } catch (e) {
      console.warn('Autentificare ArcGIS eșuată:', e);
      this.arcgisError = 'Autentificarea ArcGIS nu a reușit.';
      alert(this.arcgisError);
    }
  }

  arcgisLogout() {
    arcgisSignOut();
  }

  async logout() {
    await this.fb.logout();
    await this.router.navigateByUrl('/');
  }
}