import { LowerCasePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { Api } from '../../core/api.service';
import { AuthService, errorCode } from '../../core/auth.service';
import { DatePipe } from '../../core/format';
import { I18n } from '../../core/i18n/i18n.service';
import { TranslatePipe } from '../../core/i18n/translate.pipe';
import type { ImportBatch, ImportResult } from '../../core/models';
import { Toasts } from '../../core/toast.service';
import { Confirm } from '../../shared/confirm';
import { Dropzone } from '../../shared/dropzone';
import { Icon } from '../../shared/icon';

@Component({
  selector: 'app-imports',
  imports: [Dropzone, Icon, TranslatePipe, DatePipe, LowerCasePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <header class="head rise">
      <span class="eyebrow">{{ 'nav.imports' | t }}</span>
      <h1 class="page-title">{{ 'imports.title' | t }}</h1>
      <p class="muted">{{ 'imports.sub' | t }}</p>
    </header>

    <div class="layout">
      <section class="card rise">
        <app-dropzone (imported)="onImported($event)" />
        <p class="privacy"><app-icon name="lock" [size]="14" /> {{ 'onboarding.privacy' | t }}</p>
      </section>

      <section class="card rise" style="animation-delay: .06s">
        <div class="card-head"><h2>{{ 'imports.history' | t }}</h2><span class="chip">{{ items().length }}</span></div>
        @if (!items().length) {
          <div class="empty"><app-icon name="cloud-upload" [size]="28" /><p>{{ 'imports.empty' | t }}</p></div>
        }
        @for (b of items(); track b.id) {
          <div class="list-row">
            <span class="cat-badge file" [class.pdf]="b.fileType === 'pdf'">
              <app-icon [name]="b.fileType === 'pdf' ? 'file-text' : 'file-spreadsheet'" [size]="18" />
            </span>
            <div class="grow">
              <div class="title">{{ b.fileName }}</div>
              <div class="meta">
                {{ b.periodStart | fdate: 'short' }} → {{ b.periodEnd | fdate }} · {{ b.rowsImported }}/{{ b.rowsTotal }} {{ 'imports.imported' | t | lowercase }}
              </div>
              <div class="meta">{{ b.createdAt | fdate: 'datetime' }}</div>
            </div>
            <button class="btn btn-ghost btn-icon btn-sm" (click)="remove(b)" [attr.aria-label]="'imports.delete' | t" [title]="'imports.delete' | t">
              <app-icon name="trash" [size]="16" />
            </button>
          </div>
        }
      </section>
    </div>
  `,
  styles: `
    .head { margin-bottom: 20px; display: flex; flex-direction: column; gap: 6px; }
    .head p { margin: 0; }
    .layout { display: grid; grid-template-columns: 1fr 1fr; gap: 18px; align-items: start; }
    .privacy { display: flex; gap: 8px; align-items: center; margin: 16px 0 0; font-size: 12.5px; color: var(--ink-3); }
    .file { color: var(--cyan); background: rgba(94,231,255,.1); }
    .file.pdf { color: var(--pink); background: rgba(255,111,177,.1); }
    @media (max-width: 960px) { .layout { grid-template-columns: 1fr; gap: 12px; } }
  `,
})
export class Imports {
  private readonly api = inject(Api);
  private readonly i18n = inject(I18n);
  private readonly toasts = inject(Toasts);
  private readonly confirm = inject(Confirm);
  private readonly auth = inject(AuthService);
  protected readonly items = signal<ImportBatch[]>([]);

  constructor() {
    this.load();
  }

  load() {
    this.api.imports().subscribe((l) => this.items.set(l));
  }

  onImported(_: ImportResult) {
    this.load();
  }

  async remove(b: ImportBatch) {
    if (!(await this.confirm.ask(this.i18n.t('imports.deleteConfirm', { n: b.rowsImported })))) return;
    this.api.deleteImport(b.id).subscribe({
      next: () => {
        this.toasts.show(this.i18n.t('imports.deleted'));
        this.load();
        this.api.onboarding().subscribe((s) => this.auth.patchUser({ onboardingCompleted: s.completed }));
      },
      error: (e) => this.toasts.show(this.i18n.error(errorCode(e)), 'error'),
    });
  }
}
