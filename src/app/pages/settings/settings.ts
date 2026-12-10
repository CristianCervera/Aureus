import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Api } from '../../core/api.service';
import { AuthService, errorCode } from '../../core/auth.service';
import { CategoriesStore } from '../../core/categories.store';
import { CategoryNamePipe, DatePipe } from '../../core/format';
import { I18n } from '../../core/i18n/i18n.service';
import { TranslatePipe } from '../../core/i18n/translate.pipe';
import type { UserRule } from '../../core/models';
import { Toasts } from '../../core/toast.service';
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


  constructor() {
    this.cats.load();
    this.loadRules();
  }

  private fail = (e: unknown) => this.toasts.show(this.i18n.error(errorCode(e)), 'error');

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
