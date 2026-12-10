import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { CategoriesStore } from '../core/categories.store';
import { CategoryNamePipe, DatePipe, MoneyPipe } from '../core/format';
import type { Transaction } from '../core/models';
import { Icon } from './icon';

@Component({
  selector: 'app-tx-row',
  imports: [Icon, MoneyPipe, DatePipe, CategoryNamePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <span class="cat-badge" [style.background]="bg()" [style.color]="cat()?.color ?? '#9ca3af'">
      <app-icon [name]="cat()?.icon ?? 'tag'" [size]="18" />
    </span>
    <div class="grow">
      <div class="title">{{ tx().description }}</div>
      <div class="meta">{{ tx().date | fdate }} · {{ cat() | catName }}</div>
    </div>
    <div class="amount num" [class.pos]="tx().amountCents > 0">{{ tx().amountCents | money: 'sign' }}</div>
  `,
  host: { class: 'list-row' },
  styles: `.amount { font-weight: 650; font-size: 14.5px; white-space: nowrap; }`,
})
export class TxRow {
  readonly tx = input.required<Transaction>();
  private readonly store = inject(CategoriesStore);
  protected readonly cat = computed(() => (this.tx().categoryId ? this.store.byId().get(this.tx().categoryId!) : undefined));
  protected readonly bg = computed(() => `${this.cat()?.color ?? '#9ca3af'}22`);
}
