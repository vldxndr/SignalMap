import { AsyncPipe } from '@angular/common';
import { Component, inject } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { FirebaseService } from './core/firebase.service';

@Component({
  imports: [AsyncPipe, RouterOutlet, RouterLink, RouterLinkActive],
  selector: 'app-root',
  templateUrl: './app.html',
})
export class App {
  private router = inject(Router);
  readonly fb = inject(FirebaseService);

  async logout() {
    await this.fb.logout();
    await this.router.navigateByUrl('/');
  }
}