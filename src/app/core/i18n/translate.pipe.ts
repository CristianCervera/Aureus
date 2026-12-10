import { Pipe, PipeTransform, inject } from '@angular/core';
import { I18n } from './i18n.service';

/** Impure on purpose: re-evaluates when the language signal changes. Lookups are O(depth). */
@Pipe({ name: 't', pure: false })
export class TranslatePipe implements PipeTransform {
  private readonly i18n = inject(I18n);
  transform(key: string, params?: Record<string, string | number>): string {
    this.i18n.lang();
    return this.i18n.t(key, params);
  }
}
