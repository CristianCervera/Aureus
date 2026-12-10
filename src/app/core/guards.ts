import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from './auth.service';

export const authGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  return auth.isAuthenticated() || inject(Router).createUrlTree(['/login']);
};

export const guestGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  return !auth.isAuthenticated() || inject(Router).createUrlTree(['/dashboard']);
};

/** First access: the user must import the last 3 months before using the dashboard. */
export const onboardedGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  if (auth.user()?.onboardingCompleted) return true;
  // A superadmin without personal data lands on the admin console instead.
  return inject(Router).createUrlTree([auth.isAdmin() ? '/admin' : '/onboarding']);
};

export const adminGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  return auth.isAdmin() || inject(Router).createUrlTree(['/dashboard']);
};
