import { DOCUMENT, Injectable, computed, inject, signal } from '@angular/core';
import { en } from './en';
import { es, type Dict } from './es';

export type Lang = 'es' | 'en';
const DICTS: Record<Lang, Dict> = { es, en };
const STORAGE_KEY = 'aureus.lang';

@Injectable({ providedIn: 'root' })
export class I18n {
  private readonly doc = inject(DOCUMENT);
  readonly lang = signal<Lang>(this.initial());
  readonly locale = computed(() => (this.lang() === 'es' ? 'es-ES' : 'en-GB'));
  private readonly dict = computed(() => DICTS[this.lang()]);

  constructor() {
    this.doc.documentElement.lang = this.lang();
  }

  private initial(): Lang {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === 'es' || saved === 'en') return saved;
    return navigator.language?.toLowerCase().startsWith('es') ? 'es' : 'en';
  }

  set(lang: Lang) {
    this.lang.set(lang);
    localStorage.setItem(STORAGE_KEY, lang);
    this.doc.documentElement.lang = lang;
  }

  /** t('dashboard.hello', { name: 'Ana' }) */
  t(key: string, params?: Record<string, string | number>): string {
    let node: unknown = this.dict();
    for (const part of key.split('.')) {
      node = (node as Record<string, unknown> | undefined)?.[part];
      if (node === undefined) return key;
    }
    let out = String(node);
    if (params) for (const [k, v] of Object.entries(params)) out = out.replaceAll(`{{${k}}}`, String(v));
    return out;
  }

  /** Translates a backend error code. */
  error(code: string | undefined): string {
    if (code && (this.dict().errors as Record<string, string>)[code]) return this.t(`errors.${code}`);
    const http = code?.match(/^HTTP_(\d{3})$/);
    if (http) return this.t('errors.HTTP', { status: http[1] });
    return this.t('common.error');
  }
}
