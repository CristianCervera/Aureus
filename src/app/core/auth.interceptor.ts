import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, switchMap, throwError } from 'rxjs';
import { AuthService } from './auth.service';

/** Adds the bearer token + anti-CSRF header and transparently renews expired tokens once. */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  if (!req.url.startsWith('/api/')) return next(req);
  const auth = inject(AuthService);
  const router = inject(Router);

  const withAuth = (token: string | null) =>
    req.clone({
      setHeaders: {
        'X-Requested-With': 'aureus',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
    });

  const isAuthCall = req.url.startsWith('/api/auth/') && !req.url.startsWith('/api/auth/me') && !req.url.startsWith('/api/auth/mfa');
  return next(withAuth(auth.token())).pipe(
    catchError((err: unknown) => {
      if (!(err instanceof HttpErrorResponse) || err.status !== 401 || isAuthCall) return throwError(() => err);
      return auth.refresh().pipe(
        switchMap((token) => next(withAuth(token))),
        catchError((e) => {
          auth.clear();
          void router.navigateByUrl('/login');
          return throwError(() => e);
        }),
      );
    }),
  );
};
