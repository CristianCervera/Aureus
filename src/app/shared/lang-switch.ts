import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Api } from '../core/api.service';
import { AuthService } from '../core/auth.service';
import { I18n, type Lang } from '../core/i18n/i18n.service';

@Component({
  selector: 'app-lang-switch',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="segmented" role="group" aria-label="Language">
      <button [class.active]="i18n.lang() === 'es'" (click)="set('es')">ES</button>
      <button [class.active]="i18n.lang() === 'en'" (click)="set('en')">EN</button>
    </div>
  `,
  styles: `.segmented button { padding: 0 11px; }`,
})
export class LangSwitch {
  protected readonly i18n = inject(I18n);
  private readonly auth = inject(AuthService);
  private readonly api = inject(Api);

  set(lang: Lang) {
    this.i18n.set(lang);
    if (this.auth.user() && this.auth.user()!.language !== lang) {
      this.auth.patchUser({ language: lang });
      this.api.updateProfile({ language: lang }).subscribe({ error: () => undefined });
    }
  }
}
