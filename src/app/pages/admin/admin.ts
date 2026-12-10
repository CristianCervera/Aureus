import { ChangeDetectionStrategy, Component, computed, effect, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import type { ChartConfiguration } from 'chart.js';
import { Subject, debounceTime } from 'rxjs';
import { Api } from '../../core/api.service';
import { AuthService, errorCode } from '../../core/auth.service';
import { CategoryNamePipe, DatePipe } from '../../core/format';
import { I18n } from '../../core/i18n/i18n.service';
import { TranslatePipe } from '../../core/i18n/translate.pipe';
import type { AdminCategory, AdminStats, AdminUser, AuditEntry, Page } from '../../core/models';
import { Toasts } from '../../core/toast.service';
import { ChartComponent } from '../../shared/chart';
import { Confirm } from '../../shared/confirm';
import { ICON_NAMES, Icon } from '../../shared/icon';

type Tab = 'overview' | 'users' | 'categories' | 'audit';

@Component({
  selector: 'app-admin',
  imports: [FormsModule, RouterLink, TranslatePipe, DatePipe, CategoryNamePipe, Icon, ChartComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './admin.html',
  styleUrl: './admin.scss',
})
export class Admin {
  protected readonly auth = inject(AuthService);
  private readonly api = inject(Api);
  private readonly i18n = inject(I18n);
  private readonly toasts = inject(Toasts);
  private readonly confirm = inject(Confirm);

  protected readonly tab = signal<Tab>('overview');
  protected readonly stats = signal<AdminStats | null>(null);
  protected readonly users = signal<Page<AdminUser> | null>(null);
  protected readonly userQ = signal('');
  protected readonly userPage = signal(1);
  protected readonly categories = signal<AdminCategory[]>([]);
  protected readonly audit = signal<Page<AuditEntry> | null>(null);
  protected readonly auditAction = signal('');
  protected readonly auditPage = signal(1);
  protected readonly menuFor = signal<string | null>(null);
  protected readonly icons = ICON_NAMES;
  private readonly userSearch$ = new Subject<string>();
  private readonly auditSearch$ = new Subject<string>();

  protected newCat = { key: '', nameEs: '', nameEn: '', type: 'expense', color: '#8b7bff', icon: 'tag' };
  protected newRule: Record<string, string> = {};

  protected readonly tabs: { id: Tab; icon: string; label: string }[] = [
    { id: 'overview', icon: 'gauge', label: 'admin.overview' },
    { id: 'users', icon: 'users', label: 'admin.users' },
    { id: 'categories', icon: 'tag', label: 'admin.categories' },
    { id: 'audit', icon: 'scroll', label: 'admin.audit' },
  ];

  constructor() {
    this.userSearch$.pipe(debounceTime(300)).subscribe((q) => {
      this.userQ.set(q);
      this.userPage.set(1);
    });
    this.auditSearch$.pipe(debounceTime(300)).subscribe((q) => {
      this.auditAction.set(q);
      this.auditPage.set(1);
    });
    effect(() => {
      if (!this.auth.user()?.totpEnabled) return;
      const t = this.tab();
      if (t === 'overview') this.api.adminStats().subscribe({ next: (s) => this.stats.set(s), error: this.fail });
      if (t === 'categories') this.loadCategories();
    });
    effect(() => {
      if (!this.auth.user()?.totpEnabled || this.tab() !== 'users') return;
      this.api.adminUsers({ q: this.userQ(), page: this.userPage() }).subscribe({ next: (p) => this.users.set(p), error: this.fail });
    });
    effect(() => {
      if (!this.auth.user()?.totpEnabled || this.tab() !== 'audit') return;
      this.api.adminAudit({ action: this.auditAction(), page: this.auditPage() }).subscribe({ next: (p) => this.audit.set(p), error: this.fail });
    });
  }

  private fail = (e: unknown) => this.toasts.show(this.i18n.error(errorCode(e)), 'error');
  private ok = () => this.toasts.show(this.i18n.t('admin.done'));

  searchUsers(v: string) {
    this.userSearch$.next(v);
  }
  searchAudit(v: string) {
    this.auditSearch$.next(v);
  }

  protected readonly growthChart = computed<ChartConfiguration>(() => {
    const g = this.stats()?.growth ?? [];
    return {
      type: 'bar',
      data: {
        labels: g.map((x) => x.month),
        datasets: [{ data: g.map((x) => x.count), backgroundColor: '#8b7bffcc', borderRadius: 8, barPercentage: 0.55, maxBarThickness: 48 }],
      },
      options: {
        plugins: { legend: { display: false } },
        scales: { x: { grid: { display: false } }, y: { ticks: { precision: 0 }, border: { display: false } } },
      },
    };
  });

  private refreshUsers() {
    this.userPage.update((p) => p);
    this.api.adminUsers({ q: this.userQ(), page: this.userPage() }).subscribe({ next: (p) => this.users.set(p), error: this.fail });
  }

  update(u: AdminUser, body: { role?: string; status?: string }) {
    this.menuFor.set(null);
    this.api.adminUpdateUser(u.id, body).subscribe({ next: () => (this.ok(), this.refreshUsers()), error: this.fail });
  }

  action(u: AdminUser, a: 'revoke-sessions' | 'reset-mfa' | 'unlock') {
    this.menuFor.set(null);
    this.api.adminUserAction(u.id, a).subscribe({ next: () => (this.ok(), this.refreshUsers()), error: this.fail });
  }

  async remove(u: AdminUser) {
    this.menuFor.set(null);
    if (!(await this.confirm.ask(this.i18n.t('admin.deleteConfirm', { email: u.email })))) return;
    this.api.adminDeleteUser(u.id).subscribe({ next: () => (this.ok(), this.refreshUsers()), error: this.fail });
  }

  loadCategories() {
    this.api.adminCategories().subscribe({ next: (c) => this.categories.set(c), error: this.fail });
  }

  createCategory() {
    this.api.adminCreateCategory(this.newCat).subscribe({
      next: () => {
        this.ok();
        this.newCat = { key: '', nameEs: '', nameEn: '', type: 'expense', color: '#8b7bff', icon: 'tag' };
        this.loadCategories();
      },
      error: this.fail,
    });
  }

  async deleteCategory(c: AdminCategory) {
    if (!(await this.confirm.ask(`${this.i18n.t('admin.delete')}: ${c.nameEs} / ${c.nameEn}?`))) return;
    this.api.adminDeleteCategory(c.id).subscribe({ next: () => (this.ok(), this.loadCategories()), error: this.fail });
  }

  saveColor(c: AdminCategory, color: string) {
    this.api
      .adminUpdateCategory(c.id, { key: c.key, nameEs: c.nameEs, nameEn: c.nameEn, type: c.type, color, icon: c.icon })
      .subscribe({ next: () => this.loadCategories(), error: this.fail });
  }

  addRule(c: AdminCategory) {
    const pattern = (this.newRule[c.id] ?? '').trim();
    if (pattern.length < 2) return;
    this.api.adminCreateRule({ categoryId: c.id, pattern }).subscribe({
      next: () => {
        this.newRule[c.id] = '';
        this.loadCategories();
      },
      error: this.fail,
    });
  }

  deleteRule(id: string) {
    this.api.adminDeleteRule(id).subscribe({ next: () => this.loadCategories(), error: this.fail });
  }

  metaText(m: Record<string, unknown> | null): string {
    return m ? Object.entries(m).map(([k, v]) => `${k}: ${typeof v === 'object' ? JSON.stringify(v) : v}`).join(' · ') : '';
  }
}
