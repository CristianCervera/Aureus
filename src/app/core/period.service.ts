import { Injectable, computed, signal } from '@angular/core';
import { isoDate } from './format';

export type PeriodPreset = '1m' | '3m' | '6m' | '12m' | 'ytd' | 'custom';

/** Period shared by the dashboard and the transactions page. */
@Injectable({ providedIn: 'root' })
export class PeriodService {
  readonly preset = signal<PeriodPreset>('3m');
  readonly customFrom = signal<string>('');
  readonly customTo = signal<string>('');

  readonly range = computed(() => {
    const p = this.preset();
    const today = new Date();
    if (p === 'custom' && this.customFrom() && this.customTo()) return { from: this.customFrom(), to: this.customTo() };
    if (p === 'ytd') return { from: `${today.getFullYear()}-01-01`, to: isoDate(today) };
    const months = p === '1m' ? 1 : p === '6m' ? 6 : p === '12m' ? 12 : 3;
    const from = new Date(today);
    from.setMonth(from.getMonth() - months);
    from.setDate(from.getDate() + 1);
    return { from: isoDate(from), to: isoDate(today) };
  });
}
