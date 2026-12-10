import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from '../core/auth.service';
import { Pwa } from '../core/pwa.service';
import { TranslatePipe } from '../core/i18n/translate.pipe';
import { Icon } from '../shared/icon';
import { LangSwitch } from '../shared/lang-switch';
import { Logo } from '../shared/logo';

interface NavItem {
  path: string;
  icon: string;
  label: string;
}

@Component({
  selector: 'app-shell',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, Icon, Logo, TranslatePipe, LangSwitch],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <aside class="sidebar glass">
      <a routerLink="/dashboard" class="brand"><app-logo /></a>
      <nav>
        @for (item of nav(); track item.path) {
          <a [routerLink]="item.path" routerLinkActive="active" class="nav-link">
            <span class="ico"><app-icon [name]="item.icon" [size]="19" /></span>
            <span>{{ item.label | t }}</span>
          </a>
        }
      </nav>
      <div class="spacer"></div>
      @if (pwa.canInstall()) {
        <button class="btn install" (click)="pwa.install()"><app-icon name="download" [size]="16" /> {{ 'pwa.install' | t }}</button>
      }
      <div class="secure">
        <app-icon name="shield-check" [size]="16" />
        <span>AES-256 · 2FA</span>
      </div>
      <div class="me">
        <div class="avatar">{{ initials() }}</div>
        <div class="who">
          <strong>{{ auth.user()?.name }}</strong>
          <span>{{ auth.user()?.email }}</span>
        </div>
        <button class="btn btn-ghost btn-icon btn-sm" (click)="auth.logout()" [attr.aria-label]="'nav.logout' | t" [title]="'nav.logout' | t">
          <app-icon name="log-out" [size]="17" />
        </button>
      </div>
    </aside>

    <header class="mobile-top glass">
      <app-logo [withText]="true" />
      <div class="right">
        @if (pwa.canInstall()) {
          <button class="btn btn-ghost btn-icon btn-sm" (click)="pwa.install()" [attr.aria-label]="'pwa.install' | t" [title]="'pwa.install' | t">
            <app-icon name="download" [size]="18" />
          </button>
        }
        <app-lang-switch />
        <a routerLink="/settings" class="avatar sm" aria-label="Settings">{{ initials() }}</a>
      </div>
    </header>

    <main class="content">
      <div class="topbar">
        <div></div>
        <app-lang-switch />
      </div>
      <router-outlet />
    </main>

    <nav class="tabbar glass glass-strong" aria-label="Main">
      @for (item of nav(); track item.path) {
        <a [routerLink]="item.path" routerLinkActive="active" class="tab" [class.primary]="item.path === '/imports'">
          <app-icon [name]="item.icon" [size]="item.path === '/imports' ? 22 : 21" />
          <span>{{ item.label | t }}</span>
        </a>
      }
    </nav>
  `,
  styleUrl: './shell.scss',
})
export class Shell {
  protected readonly auth = inject(AuthService);
  protected readonly pwa = inject(Pwa);

  protected readonly nav = computed<NavItem[]>(() => [
    { path: '/dashboard', icon: 'dashboard', label: 'nav.dashboard' },
    { path: '/transactions', icon: 'list', label: 'nav.transactions' },
    { path: '/imports', icon: 'upload', label: 'nav.imports' },
    { path: '/settings', icon: 'settings', label: 'nav.settings' },
    ...(this.auth.isAdmin() ? [{ path: '/admin', icon: 'shield', label: 'nav.admin' }] : []),
  ]);

  protected readonly initials = computed(() =>
    (this.auth.user()?.name ?? '?')
      .split(/\s+/)
      .map((p) => p[0])
      .slice(0, 2)
      .join('')
      .toUpperCase(),
  );
}
