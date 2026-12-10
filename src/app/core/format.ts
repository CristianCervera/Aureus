import { Pipe, PipeTransform, inject } from '@angular/core';
import { I18n } from './i18n/i18n.service';
import type { Category, CategoryTotal } from './models';

const cache = new Map<string, Intl.NumberFormat>();
function nf(locale: string, opts: Intl.NumberFormatOptions) {
  const k = locale + JSON.stringify(opts);
  let f = cache.get(k);
  if (!f) cache.set(k, (f = new Intl.NumberFormat(locale, opts)));
  return f;
}

export function formatMoney(cents: number, locale: string, opts: { compact?: boolean; sign?: boolean } = {}) {
  const value = cents / 100;
  return nf(locale, {
    style: 'currency',
    currency: 'EUR',
    notation: opts.compact && Math.abs(value) >= 10_000 ? 'compact' : 'standard',
    maximumFractionDigits: opts.compact ? (Math.abs(value) >= 10_000 ? 1 : 0) : 2,
    minimumFractionDigits: opts.compact ? 0 : 2,
    signDisplay: opts.sign ? 'exceptZero' : 'auto',
  }).format(value);
}

/** {{ cents | money }} · {{ cents | money:'compact' }} · {{ cents | money:'sign' }} */
@Pipe({ name: 'money', pure: false })
export class MoneyPipe implements PipeTransform {
  private readonly i18n = inject(I18n);
  transform(cents: number | null | undefined, mode?: 'compact' | 'sign'): string {
    if (cents === null || cents === undefined) return '—';
    return formatMoney(cents, this.i18n.locale(), { compact: mode === 'compact', sign: mode === 'sign' });
  }
}

@Pipe({ name: 'fdate', pure: false })
export class DatePipe implements PipeTransform {
  private readonly i18n = inject(I18n);
  transform(iso: string | null | undefined, style: 'short' | 'medium' | 'month' | 'datetime' = 'medium'): string {
    if (!iso) return '—';
    const d = new Date(iso.length === 10 ? `${iso}T12:00:00Z` : iso.length === 7 ? `${iso}-15T12:00:00Z` : iso);
    const opts: Intl.DateTimeFormatOptions =
      style === 'short' ? { day: '2-digit', month: 'short' }
      : style === 'month' ? { month: 'short', year: '2-digit' }
      : style === 'datetime' ? { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }
      : { day: '2-digit', month: 'short', year: 'numeric' };
    return new Intl.DateTimeFormat(this.i18n.locale(), opts).format(d);
  }
}

/** Localised category name. */
@Pipe({ name: 'catName', pure: false })
export class CategoryNamePipe implements PipeTransform {
  private readonly i18n = inject(I18n);
  transform(c: Pick<Category | CategoryTotal, 'nameEs' | 'nameEn'> | null | undefined): string {
    if (!c) return '—';
    return this.i18n.lang() === 'es' ? c.nameEs : c.nameEn;
  }
}

export function isoDate(d: Date): string {
  return new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())).toISOString().slice(0, 10);
}
