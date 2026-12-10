import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService, errorCode } from '../../core/auth.service';
import { I18n } from '../../core/i18n/i18n.service';
import { TranslatePipe } from '../../core/i18n/translate.pipe';
import { Icon } from '../../shared/icon';
import { LangSwitch } from '../../shared/lang-switch';
import { Logo } from '../../shared/logo';
import { AuthHero } from './auth-hero';

export const PASSWORD_REGEX = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{12,128}$/;

export function passwordScore(pw: string): number {
  let s = 0;
  if (pw.length >= 12) s++;
  if (pw.length >= 16) s++;
  if (/[a-z]/.test(pw) && /[A-Z]/.test(pw)) s++;
  if (/\d/.test(pw) && /[^A-Za-z0-9]/.test(pw)) s++;
  return PASSWORD_REGEX.test(pw) ? Math.max(s, 2) : Math.min(s, 1);
}

@Component({
  selector: 'app-register',
  imports: [FormsModule, RouterLink, TranslatePipe, Icon, Logo, LangSwitch, AuthHero],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-auth-hero />
    <section class="panel glass glass-strong rise">
      <div class="top"><app-logo [withText]="false" /><app-lang-switch /></div>
      <h2>{{ 'auth.registerTitle' | t }}</h2>
      <p class="sub">{{ 'auth.registerSub' | t }}</p>
      @if (error()) { <div class="alert" role="alert">{{ error() }}</div> }
      <form (ngSubmit)="submit()">
        <div class="field">
          <label for="name">{{ 'auth.name' | t }}</label>
          <input id="name" class="input" name="name" autocomplete="name" required minlength="2" maxlength="80" [(ngModel)]="name" />
        </div>
        <div class="field">
          <label for="email">{{ 'auth.email' | t }}</label>
          <input id="email" class="input" type="email" name="email" autocomplete="email" required [(ngModel)]="email" />
        </div>
        <div class="field">
          <label for="password">{{ 'auth.password' | t }}</label>
          <div class="pw">
            <input id="password" class="input" [type]="show() ? 'text' : 'password'" name="password" autocomplete="new-password" required maxlength="128"
              [ngModel]="password()" (ngModelChange)="password.set($event)" />
            <button type="button" class="btn btn-ghost btn-icon btn-sm eye" (click)="show.set(!show())" aria-label="Show password">
              <app-icon [name]="show() ? 'eye-off' : 'eye'" [size]="17" />
            </button>
          </div>
          <div class="strength" aria-hidden="true">
            @for (i of [0, 1, 2, 3]; track i) {
              <span [style.background]="i < score() ? colors[score() - 1] : null"></span>
            }
          </div>
          <span class="hint">{{ 'auth.passwordHint' | t }}</span>
        </div>
        <label class="check" style="margin: 4px 0 20px">
          <input type="checkbox" name="terms" [(ngModel)]="accept" />
          <span>{{ 'auth.acceptTerms' | t }}</span>
        </label>
        <button class="btn btn-primary btn-block" type="submit" [disabled]="busy() || !valid()">
          <app-icon name="sparkles" [size]="16" /> {{ 'auth.register' | t }}
        </button>
      </form>
      <p class="switch">{{ 'auth.haveAccount' | t }}<a routerLink="/login">{{ 'auth.signIn' | t }}</a></p>
    </section>
  `,
  styleUrl: './auth-layout.scss',
})
export class Register {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly i18n = inject(I18n);

  name = '';
  email = '';
  accept = false;
  protected readonly password = signal('');
  protected readonly show = signal(false);
  protected readonly busy = signal(false);
  protected readonly error = signal('');
  protected readonly score = computed(() => passwordScore(this.password()));
  protected readonly colors = ['#ff6b7d', '#ffb547', '#5ee7ff', '#3ee8a3'];

  valid() {
    return this.name.trim().length >= 2 && /\S+@\S+\.\S+/.test(this.email) && PASSWORD_REGEX.test(this.password()) && this.accept;
  }

  submit() {
    this.busy.set(true);
    this.error.set('');
    this.auth
      .register({ name: this.name, email: this.email, password: this.password(), language: this.i18n.lang(), acceptTerms: this.accept })
      .subscribe({
        next: () => void this.router.navigateByUrl('/onboarding'),
        error: (e) => {
          this.busy.set(false);
          this.error.set(this.i18n.error(errorCode(e)));
        },
      });
  }
}
