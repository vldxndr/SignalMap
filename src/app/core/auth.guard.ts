import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { filter, firstValueFrom } from 'rxjs';
import { FirebaseService } from './firebase.service';

/** Permite accesul doar utilizatorilor autentificați. */
export const authGuard: CanActivateFn = async (_route, state) => {
  const fb = inject(FirebaseService);
  const router = inject(Router);

  await fb.auth.authStateReady();
  if (fb.auth.currentUser) {
    return true;
  }

  return router.createUrlTree(['/login'], {
    queryParams: { returnUrl: state.url },
  });
};

/** Permite accesul doar utilizatorilor cu rol 'admin' în Firestore. */
export const adminGuard: CanActivateFn = async (_route, state) => {
  const fb = inject(FirebaseService);
  const router = inject(Router);

  await fb.auth.authStateReady();
  if (!fb.auth.currentUser) {
    return router.createUrlTree(['/login'], {
      queryParams: { returnUrl: state.url },
    });
  }

  const role = await firstValueFrom(
    fb.role$.pipe(filter((r): r is 'user' | 'admin' => r !== null))
  );
  return role === 'admin' ? true : router.createUrlTree(['/']);
};