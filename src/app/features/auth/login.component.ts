import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { FirebaseService } from '../../core/firebase.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [FormsModule],
  template: `
    <div class="flex min-h-full items-center justify-center bg-gray-50 p-4">
      <div class="w-full max-w-md rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
        <div class="mb-6 flex rounded-lg bg-gray-100 p-1 text-sm font-medium">
          <button
            type="button"
            (click)="setMode('login')"
            [class]="
              mode === 'login'
                ? 'flex-1 rounded-md bg-white py-2 text-gray-900 shadow-xs'
                : 'flex-1 py-2 text-gray-600 hover:text-gray-900'
            "
          >
            Autentificare
          </button>
          <button
            type="button"
            (click)="setMode('register')"
            [class]="
              mode === 'register'
                ? 'flex-1 rounded-md bg-white py-2 text-gray-900 shadow-xs'
                : 'flex-1 py-2 text-gray-600 hover:text-gray-900'
            "
          >
            Cont nou
          </button>
        </div>

        <form (ngSubmit)="submit()" class="space-y-4">
          <div>
            <label for="email" class="mb-1 block text-sm font-medium text-gray-700">Email</label>
            <input
              id="email"
              name="email"
              type="email"
              required
              [(ngModel)]="email"
              placeholder="nume@exemplu.ro"
              class="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
            />
          </div>

          <div>
            <label for="password" class="mb-1 block text-sm font-medium text-gray-700">Parolă</label>
            <input
              id="password"
              name="password"
              type="password"
              required
              minlength="6"
              [(ngModel)]="password"
              placeholder="Minim 6 caractere"
              class="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
            />
          </div>

          @if (mode === 'register') {
            <div>
              <label for="confirmPassword" class="mb-1 block text-sm font-medium text-gray-700">
                Confirmă parola
              </label>
              <input
                id="confirmPassword"
                name="confirmPassword"
                type="password"
                required
                [(ngModel)]="confirmPassword"
                placeholder="Repetă parola"
                class="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
              />
            </div>
          }

          @if (error) {
            <p class="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{{ error }}</p>
          }

          <button
            type="submit"
            [disabled]="loading"
            class="w-full rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
          >
            @if (loading) {
              Se procesează...
            } @else if (mode === 'login') {
              Intră în cont
            } @else {
              Creează cont
            }
          </button>
        </form>
      </div>
    </div>
  `,
})
export class LoginComponent {
  private fb = inject(FirebaseService);
  private router = inject(Router);
  private route = inject(ActivatedRoute);

  mode: 'login' | 'register' = 'login';
  email = '';
  password = '';
  confirmPassword = '';
  loading = false;
  error = '';

  setMode(mode: 'login' | 'register') {
    this.mode = mode;
    this.error = '';
  }

  async submit() {
    this.error = '';
    const email = this.email.trim();

    if (!email || !this.password) {
      this.error = 'Completează adresa de email și parola.';
      return;
    }
    if (this.mode === 'register') {
      if (this.password.length < 6) {
        this.error = 'Parola trebuie să aibă cel puțin 6 caractere.';
        return;
      }
      if (this.password !== this.confirmPassword) {
        this.error = 'Parolele nu coincid.';
        return;
      }
    }

    this.loading = true;
    try {
      if (this.mode === 'login') {
        await this.fb.login(email, this.password);
      } else {
        await this.fb.register(email, this.password);
      }
      const returnUrl = this.route.snapshot.queryParamMap.get('returnUrl') || '/';
      await this.router.navigateByUrl(returnUrl);
    } catch (err: any) {
      this.error = this.mapError(err?.code);
    } finally {
      this.loading = false;
    }
  }

  private mapError(code?: string): string {
    switch (code) {
      case 'auth/invalid-credential':
      case 'auth/wrong-password':
      case 'auth/user-not-found':
        return 'Email sau parolă incorectă.';
      case 'auth/email-already-in-use':
        return 'Există deja un cont cu această adresă de email.';
      case 'auth/invalid-email':
        return 'Adresa de email nu este validă.';
      case 'auth/weak-password':
        return 'Parola este prea slabă (minim 6 caractere).';
      case 'auth/too-many-requests':
        return 'Prea multe încercări. Încearcă din nou mai târziu.';
      default:
        return 'A apărut o eroare la autentificare. Încearcă din nou.';
    }
  }
}