import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { Api } from '../../core/api.service';
import { AuthService, errorCode } from '../../core/auth.service';
import { CategoriesStore } from '../../core/categories.store';
import { CategoryNamePipe, DatePipe } from '../../core/format';
import { I18n } from '../../core/i18n/i18n.service';
import { TranslatePipe } from '../../core/i18n/translate.pipe';
import type { UserRule } from '../../core/models';
import { Toasts } from '../../core/toast.service';
import { Pwa } from '../../core/pwa.service';
import { Confirm } from '../../shared/confirm';
import { Icon } from '../../shared/icon';
import { LangSwitch } from '../../shared/lang-switch';
import { PASSWORD_REGEX } from '../auth/register';

@Component({
  selector: 'app-settings',
  imports: [FormsModule, TranslatePipe, Icon, LangSwitch, CategoryNamePipe, DatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './settings.html',
  styleUrl: './settings.scss',
})
export class Settings {
  protected readonly auth = inject(AuthService);
  private readonly api = inject(Api);
  private readonly i18n = inject(I18n);
  private readonly toasts = inject(Toasts);
  private readonly confirm = inject(Confirm);
  protected readonly cats = inject(CategoriesStore);
  private readonly router = inject(Router);
  protected readonly pwa = inject(Pwa);

  protected name = this.auth.user()?.name ?? '';
  protected readonly rules = signal<UserRule[]>([]);

  // password
  protected pw = { current: '', next: '', code: '' };
  protected readonly pwBusy = signal(false);

  // mfa
  protected readonly mfaSetup = signal<{ qrDataUrl: string; secret: string } | null>(null);
  protected mfaCode = '';
  protected readonly mfaDisabling = signal(false);
  protected mfaPw = '';

  // delete
  protected readonly deleting = signal(false);
  protected delPw = '';
  protected delCode = '';

  // delete transactions (keeps the account)
  protected readonly purging = signal(false);
  protected readonly purgeBusy = signal(false);
  protected readonly today = new Date().toISOString().slice(0, 10);
  protected purge = this.emptyPurge();


  constructor() {
    this.cats.load();
    this.loadRules();
  }

  private fail = (e: unknown) => {
    const code = errorCode(e);
    // Here only the password is asked, so "wrong e-mail or password" would mislead.
    this.toasts.show(code === 'INVALID_CREDENTIALS' ? this.i18n.t('settings.wrongPassword') : this.i18n.error(code), 'error');
  };

  loadRules() {
    this.api.myRules().subscribe((r) => this.rules.set(r));
  }

  saveProfile() {
    this.api.updateProfile({ name: this.name }).subscribe({
      next: (u) => {
        this.auth.patchUser({ name: u.name });
        this.toasts.show(this.i18n.t('settings.saved'));
      },
      error: this.fail,
    });
  }

  newPasswordValid() {
    return PASSWORD_REGEX.test(this.pw.next);
  }

  changePassword() {
    this.pwBusy.set(true);
    this.api.changePassword({ currentPassword: this.pw.current, newPassword: this.pw.next, ...(this.pw.code ? { code: this.pw.code } : {}) }).subscribe({
      next: () => {
        this.toasts.show(this.i18n.t('settings.passwordChanged'), 'info', 6000);
        this.auth.clear();
        location.assign('/login');
      },
      error: (e) => {
        this.pwBusy.set(false);
        this.fail(e);
      },
    });
  }

  startMfa() {
    this.api.mfaSetup().subscribe({ next: (r) => this.mfaSetup.set(r), error: this.fail });
  }

  enableMfa() {
    this.api.mfaEnable(this.mfaCode).subscribe({
      next: () => {
        this.mfaSetup.set(null);
        this.mfaCode = '';
        this.auth.patchUser({ totpEnabled: true });
        this.toasts.show(this.i18n.t('settings.mfaEnabled'));
      },
      error: this.fail,
    });
  }

  disableMfa() {
    this.api.mfaDisable(this.mfaPw, this.mfaCode).subscribe({
      next: () => {
        this.mfaDisabling.set(false);
        this.mfaPw = '';
        this.mfaCode = '';
        this.auth.patchUser({ totpEnabled: false });
        this.toasts.show(this.i18n.t('settings.mfaDisabled'));
      },
      error: this.fail,
    });
  }

  async logoutAll() {
    if (await this.confirm.ask(this.i18n.t('settings.logoutAllText'), false)) await this.auth.logout(true);
  }

  deleteRule(r: UserRule) {
    this.api.deleteRule(r.id).subscribe({ next: () => this.loadRules(), error: this.fail });
  }

  exportData() {
    this.api.exportData().subscribe({
      next: (data) => {
        const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `aureus-export-${new Date().toISOString().slice(0, 10)}.json`;
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
      },
      error: this.fail,
    });
  }

  private emptyPurge() {
    return { scope: 'range' as 'range' | 'all', from: '', to: '', password: '', code: '' };
  }

  cancelPurge() {
    this.purging.set(false);
    this.purge = this.emptyPurge();
  }

  purgeReady() {
    if (this.purgeBusy() || !this.purge.password) return false;
    if (this.auth.user()?.totpEnabled && this.purge.code.length !== 6) return false;
    return this.purge.scope === 'all' || (!!this.purge.from && !!this.purge.to && this.purge.from <= this.purge.to);
  }

  async deleteData() {
    const p = this.purge;
    const fmt = (d: string) => new Date(`${d}T00:00:00Z`).toLocaleDateString(this.i18n.locale(), { timeZone: 'UTC' });
    const question =
      p.scope === 'all'
        ? this.i18n.t('settings.purgeConfirmAll')
        : this.i18n.t('settings.purgeConfirmRange', { from: fmt(p.from), to: fmt(p.to) });
    if (!(await this.confirm.ask(question))) return;
    this.purgeBusy.set(true);
    this.api
      .deleteData({
        scope: p.scope,
        ...(p.scope === 'range' ? { from: p.from, to: p.to } : {}),
        password: p.password,
        ...(p.code ? { code: p.code } : {}),
      })
      .subscribe({
        next: ({ deleted, onboarding }) => {
          this.purgeBusy.set(false);
          this.cancelPurge();
          this.toasts.show(deleted ? this.i18n.t('settings.purgeDone', { n: deleted }) : this.i18n.t('settings.purgeNone'));
          this.auth.patchUser({ onboardingCompleted: onboarding.completed });
          if (!onboarding.completed && !this.auth.isAdmin()) this.router.navigateByUrl('/onboarding');
        },
        error: (e) => {
          this.purgeBusy.set(false);
          this.fail(e);
        },
      });
  }

  deleteAccount() {
    this.api.deleteAccount({ password: this.delPw, ...(this.delCode ? { code: this.delCode } : {}) }).subscribe({
      next: () => {
        this.auth.clear();
        location.assign('/register');
      },
      error: this.fail,
    });
  }
}
