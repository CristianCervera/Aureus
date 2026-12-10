import { ChangeDetectionStrategy, Component, computed, effect, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { Subject, debounceTime } from 'rxjs';
import { Api } from '../../core/api.service';
import { errorCode } from '../../core/auth.service';
import { CategoriesStore } from '../../core/categories.store';
import { CategoryNamePipe, DatePipe, MoneyPipe } from '../../core/format';
import { I18n } from '../../core/i18n/i18n.service';
import { TranslatePipe } from '../../core/i18n/translate.pipe';
import type { Category, Transaction } from '../../core/models';
import { PeriodService } from '../../core/period.service';
import { Toasts } from '../../core/toast.service';
import { Confirm } from '../../shared/confirm';
import { Icon } from '../../shared/icon';
import { PeriodPicker } from '../../shared/period-picker';

/** Suggests a rule keyword: the first meaningful words of the description. */
function suggestPattern(desc: string): string {
  const stop = /^(compra|pago|tarj\.?|tarjeta|recibo|adeudo|card|payment|purchase|en|de|a|con)$/i;
  return desc
    .replace(/[*#]\S*/g, ' ')
    .replace(/\b\d[\d./:-]*\b/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 1 && !stop.test(w))
    .slice(0, 2)
    .join(' ')
    .toLowerCase();
}

@Component({
  selector: 'app-transactions',
  imports: [FormsModule, TranslatePipe, MoneyPipe, DatePipe, CategoryNamePipe, Icon, PeriodPicker],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './transactions.html',
  styleUrl: './transactions.scss',
})
export class Transactions {
  private readonly api = inject(Api);
  private readonly i18n = inject(I18n);
  private readonly toasts = inject(Toasts);
  private readonly confirm = inject(Confirm);
  protected readonly period = inject(PeriodService);
  protected readonly cats = inject(CategoriesStore);

  protected readonly q = signal('');
  protected readonly categoryId = signal('');
  protected readonly type = signal<'' | 'income' | 'expense'>('');
  protected readonly sort = signal('-date');
  protected readonly page = signal(1);
  protected readonly pageSize = 25;

  protected readonly items = signal<Transaction[]>([]);
  protected readonly total = signal(0);
  protected readonly loading = signal(true);
  protected readonly pages = computed(() => Math.max(1, Math.ceil(this.total() / this.pageSize)));
  private readonly search$ = new Subject<string>();
  private readonly reload = signal(0);

  // edit dialog
  protected readonly editing = signal<Transaction | null>(null);
  protected editCategory = '';
  protected editPattern = '';
  protected editLearn = false;
  protected editApply = true;
  protected readonly saving = signal(false);

  protected readonly editOptions = computed<Category[]>(() => {
    const tx = this.editing();
    if (!tx) return [];
    const type = tx.amountCents >= 0 ? 'income' : 'expense';
    return this.cats.list().filter((c) => c.type === type);
  });

  constructor() {
    this.cats.load();
    const qp = inject(ActivatedRoute).snapshot.queryParamMap;
    if (qp.get('categoryId')) this.categoryId.set(qp.get('categoryId')!);
    this.search$.pipe(debounceTime(300)).subscribe((v) => {
      this.q.set(v);
      this.page.set(1);
    });

    effect((onCleanup) => {
      const { from, to } = this.period.range();
      this.reload();
      this.loading.set(true);
      const sub = this.api
        .transactions({
          from, to, q: this.q(), categoryId: this.categoryId(), type: this.type(), sort: this.sort(), page: this.page(), pageSize: this.pageSize,
        })
        .subscribe({
          next: (r) => {
            this.items.set(r.items);
            this.total.set(r.total);
            this.loading.set(false);
          },
          error: () => this.loading.set(false),
        });
      onCleanup(() => sub.unsubscribe());
    });
  }

  onSearch(v: string) {
    this.search$.next(v);
  }

  setFilter<T>(sig: { set(v: T): void }, v: T) {
    sig.set(v);
    this.page.set(1);
  }

  cat(id: string | null) {
    return id ? this.cats.byId().get(id) : undefined;
  }

  open(tx: Transaction) {
    this.editing.set(tx);
    this.editCategory = tx.categoryId ?? '';
    this.editPattern = suggestPattern(tx.description);
    this.editLearn = false;
    this.editApply = true;
  }

  save() {
    const tx = this.editing();
    if (!tx || !this.editCategory) return;
    this.saving.set(true);
    this.api
      .updateTransaction(tx.id, {
        categoryId: this.editCategory,
        ...(this.editLearn && this.editPattern.trim().length >= 3 ? { rulePattern: this.editPattern.trim(), applyToSimilar: this.editApply } : {}),
      })
      .subscribe({
        next: (r) => {
          this.saving.set(false);
          this.editing.set(null);
          this.toasts.show(r.updated > 1 ? this.i18n.t('tx.updatedMany', { n: r.updated }) : this.i18n.t('tx.updated'));
          this.reload.update((n) => n + 1);
        },
        error: (e) => {
          this.saving.set(false);
          this.toasts.show(this.i18n.error(errorCode(e)), 'error');
        },
      });
  }

  async remove(tx: Transaction) {
    if (!(await this.confirm.ask(this.i18n.t('tx.deleteConfirm')))) return;
    this.api.deleteTransaction(tx.id).subscribe({
      next: () => {
        this.editing.set(null);
        this.reload.update((n) => n + 1);
      },
      error: (e) => this.toasts.show(this.i18n.error(errorCode(e)), 'error'),
    });
  }
}
