import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService, errorCode } from '../../core/auth.service';
import { I18n } from '../../core/i18n/i18n.service';
import { TranslatePipe } from '../../core/i18n/translate.pipe';
import { Icon } from '../../shared/icon';
import { LangSwitch } from '../../shared/lang-switch';
import { Logo } from '../../shared/logo';
import { AuthHero } from './auth-hero';

@Component({
  selector: 'app-login',
  imports: [FormsModule, RouterLink, TranslatePipe, Icon, Logo, LangSwitch, AuthHero],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-auth-hero />
    <section class="panel glass glass-strong rise">
      <div class="top"><app-logo [withText]="false" /><app-lang-switch /></div>

      @if (!mfaToken()) {
        <h2>{{ 'auth.loginTitle' | t }}</h2>
        <p class="sub">{{ 'auth.loginSub' | t }}</p>
        @if (error()) { <div class="alert" role="alert">{{ error() }}</div> }
        <form (ngSubmit)="submit()" autocomplete="on">
          <div class="field">
            <label for="email">{{ 'auth.email' | t }}</label>
            <input id="email" class="input" type="email" name="email" autocomplete="username" required [(ngModel)]="email" />
          </div>
          <div class="field">
            <label for="password">{{ 'auth.password' | t }}</label>
            <div class="pw">
              <input id="password" class="input" [type]="show() ? 'text' : 'password'" name="password" autocomplete="current-password" required [(ngModel)]="password" />
              <button type="button" class="btn btn-ghost btn-icon btn-sm eye" (click)="show.set(!show())" aria-label="Show password">
                <app-icon [name]="show() ? 'eye-off' : 'eye'" [size]="17" />
              </button>
            </div>
          </div>
          <button class="btn btn-primary btn-block" type="submit" [disabled]="busy() || !email || !password">
            <app-icon name="lock" [size]="16" /> {{ 'auth.login' | t }}
          </button>
        </form>
        <p class="switch">{{ 'auth.noAccount' | t }}<a routerLink="/register">{{ 'auth.createOne' | t }}</a></p>
      } @else {
        <h2>{{ 'auth.mfaTitle' | t }}</h2>
        <p class="sub">{{ 'auth.mfaSub' | t }}</p>
        @if (error()) { <div class="alert" role="alert">{{ error() }}</div> }
        <form (ngSubmit)="submitMfa()">
          <div class="field">
            <input class="input otp-input" name="code" inputmode="numeric" autocomplete="one-time-code" maxlength="6" pattern="[0-9]{6}" required [(ngModel)]="code" autofocus />
          </div>
          <button class="btn btn-primary btn-block" type="submit" [disabled]="busy() || code.length !== 6">
            <app-icon name="fingerprint" [size]="16" /> {{ 'auth.verify' | t }}
          </button>
          <button class="btn btn-ghost btn-block" type="button" style="margin-top:8px" (click)="mfaToken.set(null); code = ''">{{ 'auth.back' | t }}</button>
        </form>
      }
    </section>
  `,
  styleUrl: './auth-layout.scss',
})
export class Login {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly i18n = inject(I18n);

  email = '';
  password = '';
  code = '';
  protected readonly show = signal(false);
  protected readonly busy = signal(false);
  protected readonly error = signal('');
  protected readonly mfaToken = signal<string | null>(null);

  submit() {
    this.busy.set(true);
    this.error.set('');
    this.auth.login(this.email, this.password).subscribe({
      next: (r) => {
        this.busy.set(false);
        this.password = '';
        if ('mfaRequired' in r) this.mfaToken.set(r.mfaToken);
        else void this.router.navigateByUrl('/dashboard');
      },
      error: (e) => {
        this.busy.set(false);
        this.error.set(this.i18n.error(errorCode(e)));
      },
    });
  }

  submitMfa() {
    this.busy.set(true);
    this.error.set('');
    this.auth.loginMfa(this.mfaToken()!, this.code).subscribe({
      next: () => void this.router.navigateByUrl('/dashboard'),
      error: (e) => {
        this.busy.set(false);
        this.code = '';
        const c = errorCode(e);
        this.error.set(this.i18n.error(c));
        if (c === 'MFA_EXPIRED') this.mfaToken.set(null);
      },
    });
  }
}
