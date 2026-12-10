import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, firstValueFrom, finalize, map, shareReplay, tap } from 'rxjs';
import { I18n } from './i18n/i18n.service';
import type { MfaChallenge, SessionResponse, UserProfile } from './models';

/**
 * Access token lives only in memory (never in localStorage) so XSS cannot
 * persist it. The refresh token is an HttpOnly cookie the JS cannot read.
 */
@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  private readonly i18n = inject(I18n);

  private accessToken: string | null = null;
  private refresh$: Observable<string> | null = null;
  private expiryTimer?: ReturnType<typeof setTimeout>;

  readonly user = signal<UserProfile | null>(null);
  readonly isAuthenticated = computed(() => !!this.user());
  readonly isAdmin = computed(() => this.user()?.role === 'superadmin');

  token(): string | null {
    return this.accessToken;
  }

  private apply(res: SessionResponse) {
    this.accessToken = res.accessToken;
    this.user.set(res.user);
    this.i18n.set(res.user.language);
    clearTimeout(this.expiryTimer);
    // Refresh silently one minute before expiry.
    this.expiryTimer = setTimeout(() => this.refresh().subscribe({ error: () => undefined }), Math.max(10, res.expiresIn - 60) * 1000);
  }

  /** Called once on start-up to restore the session from the refresh cookie. */
  async restore(): Promise<void> {
    try {
      await firstValueFrom(this.refresh());
    } catch {
      this.clear();
    }
  }

  refresh(): Observable<string> {
    this.refresh$ ??= this.http.post<SessionResponse>('/api/auth/refresh', {}, { withCredentials: true }).pipe(
      tap((r) => this.apply(r)),
      map((r) => r.accessToken),
      finalize(() => (this.refresh$ = null)),
      shareReplay(1),
    );
    return this.refresh$;
  }

  login(email: string, password: string): Observable<SessionResponse | MfaChallenge> {
    return this.http
      .post<SessionResponse | MfaChallenge>('/api/auth/login', { email, password }, { withCredentials: true })
      .pipe(tap((r) => 'accessToken' in r && this.apply(r)));
  }

  loginMfa(mfaToken: string, code: string): Observable<SessionResponse> {
    return this.http.post<SessionResponse>('/api/auth/login/mfa', { mfaToken, code }, { withCredentials: true }).pipe(tap((r) => this.apply(r)));
  }

  register(data: { email: string; password: string; name: string; language: 'es' | 'en'; acceptTerms: boolean }) {
    return this.http.post<SessionResponse>('/api/auth/register', data, { withCredentials: true }).pipe(tap((r) => this.apply(r)));
  }

  patchUser(patch: Partial<UserProfile>) {
    const u = this.user();
    if (u) this.user.set({ ...u, ...patch });
  }

  async logout(everywhere = false): Promise<void> {
    try {
      await firstValueFrom(
        everywhere
          ? this.http.post('/api/auth/logout-all', {}, { withCredentials: true })
          : this.http.post('/api/auth/logout', {}, { withCredentials: true }),
      );
    } catch {
      /* ignore */
    }
    this.clear();
    await this.router.navigateByUrl('/login');
  }

  clear() {
    this.accessToken = null;
    clearTimeout(this.expiryTimer);
    this.user.set(null);
  }
}

/** Turns any HTTP failure into a code the UI can explain; never an empty string for HTTP errors. */
export function errorCode(err: unknown): string {
  if (err instanceof HttpErrorResponse) {
    if (err.status === 0) return 'NETWORK';
    if (err.status === 429 && err.error?.message !== 'ACCOUNT_LOCKED') return 'TOO_MANY_REQUESTS';
    if (err.status === 413) return 'FILE_TOO_LARGE';
    // Gateways (Render waking the instance, a restart, a timeout) answer without our JSON body.
    if (err.status === 502 || err.status === 503 || err.status === 504) return 'SERVER_UNAVAILABLE';
    if (err.status >= 500) return 'INTERNAL_ERROR';
    const msg = err.error?.message;
    const code = Array.isArray(msg) ? String(msg[0]) : typeof msg === 'string' ? msg : '';
    return /^[A-Z][A-Z0-9_]+$/.test(code) ? code : `HTTP_${err.status}`;
  }
  return '';
}

/** The library's own words for a failure the API could only classify roughly. */
export function errorDetail(err: unknown): string | undefined {
  const detail = err instanceof HttpErrorResponse ? err.error?.detail : undefined;
  return typeof detail === 'string' ? detail.slice(0, 200) : undefined;
}

/** The reference the API attaches to unexpected errors, to quote when reporting them. */
export function errorRef(err: unknown): string | undefined {
  const ref = err instanceof HttpErrorResponse ? err.error?.ref : undefined;
  return typeof ref === 'string' && /^[0-9A-F]{8}$/.test(ref) ? ref : undefined;
}
