import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, switchMap, throwError } from 'rxjs';
import { AuthService, errorCode } from './auth.service';

const CREDENTIAL_ERRORS = new Set(['INVALID_CREDENTIALS', 'MFA_INVALID']);

/** Adds the bearer token + anti-CSRF header and transparently renews expired tokens once. */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  if (!req.url.startsWith('/api/')) return next(req);
  const auth = inject(AuthService);
  const router = inject(Router);

  const withAuth = (token: string | null) =>
    req.clone({
      setHeaders: {
        'X-Requested-With': 'aureus',
        // Keep the service worker out of API traffic: it caches nothing there, and Safari can
        // truncate file uploads that pass through a service worker.
        'ngsw-bypass': 'true',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
    });

  const isAuthCall = req.url.startsWith('/api/auth/') && !req.url.startsWith('/api/auth/me') && !req.url.startsWith('/api/auth/mfa');
  return next(withAuth(auth.token())).pipe(
    catchError((err: unknown) => {
      if (!(err instanceof HttpErrorResponse) || err.status !== 401 || isAuthCall) return throwError(() => err);
      // A wrong password or 2FA code on a signed-in request is not an expired session.
      if (CREDENTIAL_ERRORS.has(errorCode(err))) return throwError(() => err);
      return auth.refresh().pipe(
        catchError((e) => {
          // Only a failed renewal ends the session; an error from the retried request is passed on.
          auth.clear();
          void router.navigateByUrl('/login');
          return throwError(() => e);
        }),
        switchMap((token) => next(withAuth(token))),
      );
    }),
  );
};
