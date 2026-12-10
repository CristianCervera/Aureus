import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TranslatePipe } from '../core/i18n/translate.pipe';
import { PeriodService, type PeriodPreset } from '../core/period.service';

@Component({
  selector: 'app-period-picker',
  imports: [TranslatePipe, FormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="segmented" role="tablist">
      @for (p of presets; track p) {
        <button role="tab" [class.active]="period.preset() === p" [attr.aria-selected]="period.preset() === p" (click)="select(p)">
          {{ 'period.' + p | t }}
        </button>
      }
    </div>
    @if (period.preset() === 'custom') {
      <div class="custom">
        <input class="input" type="date" [ngModel]="period.customFrom()" (ngModelChange)="period.customFrom.set($event)" [attr.aria-label]="'period.from' | t" />
        <span class="muted">→</span>
        <input class="input" type="date" [ngModel]="period.customTo()" (ngModelChange)="period.customTo.set($event)" [attr.aria-label]="'period.to' | t" />
      </div>
    }
  `,
  styles: `
    :host { display: flex; gap: 10px; align-items: center; flex-wrap: wrap; }
    .segmented { max-width: 100%; overflow-x: auto; scrollbar-width: none; }
    .custom { display: flex; gap: 8px; align-items: center; }
    .custom .input { height: 38px; width: 150px; font-size: 13px; color-scheme: dark; }
  `,
})
export class PeriodPicker {
  protected readonly period = inject(PeriodService);
  protected readonly presets: PeriodPreset[] = ['1m', '3m', '6m', '12m', 'ytd', 'custom'];

  select(p: PeriodPreset) {
    if (p === 'custom' && !this.period.customFrom()) {
      const r = this.period.range();
      this.period.customFrom.set(r.from);
      this.period.customTo.set(r.to);
    }
    this.period.preset.set(p);
  }
}
