import { ChangeDetectionStrategy, Component, computed, effect, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import type { ChartConfiguration, ScriptableContext } from 'chart.js';
import { Api } from '../../core/api.service';
import { AuthService } from '../../core/auth.service';
import { CategoriesStore } from '../../core/categories.store';
import { CategoryNamePipe, MoneyPipe, formatMoney } from '../../core/format';
import { I18n } from '../../core/i18n/i18n.service';
import { TranslatePipe } from '../../core/i18n/translate.pipe';
import type { DashboardData } from '../../core/models';
import { PeriodService } from '../../core/period.service';
import { ChartComponent } from '../../shared/chart';
import { Icon } from '../../shared/icon';
import { PeriodPicker } from '../../shared/period-picker';
import { TxRow } from '../../shared/tx-row';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function vgradient(color: string, from = 0.55, to = 0.02): any {
  return (ctx: ScriptableContext<'line' | 'bar'>) => {
    const { chart } = ctx;
    const area = chart.chartArea;
    if (!area) return color;
    const g = chart.ctx.createLinearGradient(0, area.top, 0, area.bottom);
    const hex = (a: number) => color + Math.round(a * 255).toString(16).padStart(2, '0');
    g.addColorStop(0, hex(from));
    g.addColorStop(1, hex(to));
    return g;
  };
}

function delta(cur: number, prev: number): number | null {
  if (!prev) return null;
  return Math.round(((cur - prev) / Math.abs(prev)) * 1000) / 10;
}

@Component({
  selector: 'app-dashboard',
  imports: [TranslatePipe, MoneyPipe, CategoryNamePipe, Icon, ChartComponent, PeriodPicker, TxRow, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.scss',
})
export class Dashboard {
  private readonly api = inject(Api);
  private readonly i18n = inject(I18n);
  protected readonly auth = inject(AuthService);
  protected readonly period = inject(PeriodService);
  protected readonly cats = inject(CategoriesStore);

  protected readonly data = signal<DashboardData | null>(null);
  protected readonly loading = signal(true);
  protected readonly catMode = signal<'expense' | 'income'>('expense');

  constructor() {
    this.cats.load();
    effect((onCleanup) => {
      const { from, to } = this.period.range();
      this.loading.set(true);
      const sub = this.api.dashboard(from, to).subscribe({
        next: (d) => {
          this.data.set(d);
          this.loading.set(false);
        },
        error: () => this.loading.set(false),
      });
      onCleanup(() => sub.unsubscribe());
    });
  }

  protected readonly firstName = computed(() => this.auth.user()?.name.split(' ')[0] ?? '');

  protected readonly kpis = computed(() => {
    const d = this.data();
    if (!d) return null;
    return {
      net: { value: d.totals.net, delta: delta(d.totals.net, d.previous.net) },
      income: { value: d.totals.income, delta: delta(d.totals.income, d.previous.income) },
      expenses: { value: d.totals.expenses, delta: delta(d.totals.expenses, d.previous.expenses) },
      savings: { value: d.totals.savingsRate, delta: d.previous.income ? Math.round((d.totals.savingsRate - d.previous.savingsRate) * 10) / 10 : null },
    };
  });

  protected readonly savingsDash = computed(() => {
    const r = Math.max(0, Math.min(100, this.data()?.totals.savingsRate ?? 0));
    return 201.06 * (1 - r / 100);
  });

  protected readonly catList = computed(() => (this.data()?.categories ?? []).filter((c) => c.type === this.catMode()));
  protected readonly catTotal = computed(() => this.catList().reduce((s, c) => s + c.total, 0));

  private money(v: number) {
    return formatMoney(v, this.i18n.locale(), { compact: true });
  }

  protected readonly monthlyChart = computed<ChartConfiguration>(() => {
    const d = this.data();
    const lang = this.i18n.lang();
    const months = d?.monthly ?? [];
    const fmt = new Intl.DateTimeFormat(this.i18n.locale(), { month: 'short' });
    return {
      type: 'bar',
      data: {
        labels: months.map((m) => fmt.format(new Date(`${m.month}-15T12:00:00Z`))),
        datasets: [
          {
            type: 'bar', label: this.i18n.t('dashboard.income'), data: months.map((m) => m.income / 100),
            backgroundColor: vgradient('#3ee8a3', 0.95, 0.25), borderRadius: 10, borderSkipped: false, barPercentage: 0.62, categoryPercentage: 0.6,
          },
          {
            type: 'bar', label: this.i18n.t('dashboard.expenses'), data: months.map((m) => m.expenses / 100),
            backgroundColor: vgradient('#ff6fb1', 0.95, 0.25), borderRadius: 10, borderSkipped: false, barPercentage: 0.62, categoryPercentage: 0.6,
          },
          {
            type: 'line', label: this.i18n.t('dashboard.net'), data: months.map((m) => m.net / 100),
            borderColor: '#f6c86e', backgroundColor: '#f6c86e', borderWidth: 2.5, tension: 0.4, pointRadius: 4, pointHoverRadius: 6,
            pointBackgroundColor: '#0b0f1e', pointBorderWidth: 2,
          },
        ],
      } as never,
      options: {
        interaction: { mode: 'index', intersect: false },
        plugins: {
          legend: { display: false },
          tooltip: { callbacks: { label: (c) => ` ${c.dataset.label}: ${this.money(Number(c.raw) * 100)}` } },
        },
        scales: {
          x: { grid: { display: false }, border: { display: false } },
          y: { border: { display: false }, ticks: { callback: (v) => this.money(Number(v) * 100), maxTicksLimit: 5 } },
        },
        locale: lang,
      },
    };
  });

  protected readonly donutChart = computed<ChartConfiguration>(() => {
    const list = this.catList();
    return {
      type: 'doughnut',
      data: {
        labels: list.map((c) => (this.i18n.lang() === 'es' ? c.nameEs : c.nameEn)),
        datasets: [
          {
            data: list.map((c) => c.total / 100),
            backgroundColor: list.map((c) => c.color),
            borderColor: 'rgba(8,11,22,0.9)',
            borderWidth: 3,
            hoverOffset: 10,
            borderRadius: 6,
            spacing: 2,
          },
        ],
      },
      options: {
        cutout: '74%',
        plugins: {
          legend: { display: false },
          tooltip: { callbacks: { label: (c: { raw: unknown }) => ` ${this.money(Number(c.raw) * 100)}` } },
        },
      } as never,
    };
  });

  protected readonly cashflowChart = computed<ChartConfiguration>(() => {
    const pts = this.data()?.cashflow ?? [];
    const fmt = new Intl.DateTimeFormat(this.i18n.locale(), { day: '2-digit', month: 'short' });
    return {
      type: 'line',
      data: {
        labels: pts.map((p) => fmt.format(new Date(`${p.date}T12:00:00Z`))),
        datasets: [
          {
            label: this.i18n.t('dashboard.cashflow'),
            data: pts.map((p) => p.cumulative / 100),
            borderColor: '#5ee7ff',
            backgroundColor: vgradient('#5ee7ff', 0.35, 0),
            fill: true,
            tension: 0.35,
            borderWidth: 2.2,
            pointRadius: 0,
            pointHoverRadius: 5,
            pointBackgroundColor: '#5ee7ff',
          },
        ],
      },
      options: {
        interaction: { mode: 'index', intersect: false },
        plugins: { legend: { display: false }, tooltip: { callbacks: { label: (c) => ` ${this.money(Number(c.raw) * 100)}` } } },
        scales: {
          x: { grid: { display: false }, border: { display: false }, ticks: { maxTicksLimit: 6, maxRotation: 0 } },
          y: { border: { display: false }, ticks: { callback: (v) => this.money(Number(v) * 100), maxTicksLimit: 5 } },
        },
      },
    };
  });

  protected readonly merchantMax = computed(() => Math.max(1, ...(this.data()?.topMerchants ?? []).map((m) => m.total)));
}
