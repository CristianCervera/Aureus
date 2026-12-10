import { ChangeDetectionStrategy, Component, Injectable, inject, signal } from '@angular/core';
import { TranslatePipe } from '../core/i18n/translate.pipe';

interface ConfirmRequest {
  text: string;
  danger: boolean;
  resolve: (ok: boolean) => void;
}

@Injectable({ providedIn: 'root' })
export class Confirm {
  readonly current = signal<ConfirmRequest | null>(null);

  ask(text: string, danger = true): Promise<boolean> {
    return new Promise((resolve) => this.current.set({ text, danger, resolve }));
  }

  close(ok: boolean) {
    this.current()?.resolve(ok);
    this.current.set(null);
  }
}

@Component({
  selector: 'app-confirm',
  imports: [TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (c.current(); as req) {
      <div class="backdrop" (click)="c.close(false)">
        <div class="dialog glass glass-strong" role="alertdialog" aria-modal="true" (click)="$event.stopPropagation()">
          <p class="text">{{ req.text }}</p>
          <div class="actions">
            <button class="btn" (click)="c.close(false)">{{ 'tx.cancel' | t }}</button>
            <button class="btn" [class.btn-danger]="req.danger" [class.btn-primary]="!req.danger" (click)="c.close(true)">{{ 'common.confirm' | t }}</button>
          </div>
        </div>
      </div>
    }
  `,
  styles: `
    .text { margin: 0 0 22px; font-size: 15.5px; line-height: 1.5; }
    .actions { display: flex; justify-content: flex-end; gap: 10px; }
  `,
})
export class ConfirmDialog {
  protected readonly c = inject(Confirm);
}
