import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Toasts } from '../core/toast.service';
import { Icon } from './icon';

@Component({
  selector: 'app-toasts',
  imports: [Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="stack" aria-live="polite">
      @for (t of toasts.items(); track t.id) {
        <button class="toast glass glass-strong" [class]="t.kind" (click)="toasts.dismiss(t.id)">
          <app-icon [name]="t.kind === 'error' ? 'alert' : t.kind === 'info' ? 'sparkles' : 'circle-check'" [size]="18" />
          <span>{{ t.text }}</span>
        </button>
      }
    </div>
  `,
  styles: `
    .stack { position: fixed; z-index: 200; right: 20px; top: 20px; display: flex; flex-direction: column; gap: 10px; max-width: min(380px, calc(100vw - 40px)); }
    .toast { all: unset; cursor: pointer; display: flex; gap: 10px; align-items: center; padding: 13px 16px; border-radius: 18px !important; font-size: 14px; animation: pop .4s var(--ease); }
    .toast.ok app-icon { color: var(--green); }
    .toast.error app-icon { color: var(--red); }
    .toast.info app-icon { color: var(--cyan); }
    @media (max-width: 720px) { .stack { top: auto; bottom: calc(96px + env(safe-area-inset-bottom)); right: 12px; left: 12px; max-width: none; } }
  `,
})
export class ToastsComponent {
  protected readonly toasts = inject(Toasts);
}
