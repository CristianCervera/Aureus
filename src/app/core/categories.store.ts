import { Injectable, computed, inject, signal } from '@angular/core';
import { Api } from './api.service';
import type { Category } from './models';

@Injectable({ providedIn: 'root' })
export class CategoriesStore {
  private readonly api = inject(Api);
  readonly list = signal<Category[]>([]);
  readonly byId = computed(() => new Map(this.list().map((c) => [c.id, c])));
  private loaded = false;

  load(force = false) {
    if (this.loaded && !force) return;
    this.loaded = true;
    this.api.categories().subscribe({ next: (l) => this.list.set(l), error: () => (this.loaded = false) });
  }
}
