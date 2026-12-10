import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Api } from '../../core/api.service';
import { AuthService } from '../../core/auth.service';
import { DatePipe } from '../../core/format';
import { TranslatePipe } from '../../core/i18n/translate.pipe';
import type { ImportResult, OnboardingStatus } from '../../core/models';
import { Dropzone } from '../../shared/dropzone';
import { Icon } from '../../shared/icon';
import { LangSwitch } from '../../shared/lang-switch';
import { Logo } from '../../shared/logo';

@Component({
  selector: 'app-onboarding',
  imports: [Dropzone, Icon, Logo, LangSwitch, TranslatePipe, DatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <header class="bar">
      <app-logo />
      <div class="right">
        <app-lang-switch />
        <button class="btn btn-ghost btn-sm" (click)="auth.logout()"><app-icon name="log-out" [size]="16" /> {{ 'nav.logout' | t }}</button>
      </div>
    </header>

    <div class="wrap">
      <section class="intro rise">
        <span class="eyebrow">{{ 'dashboard.hello' | t: { name: auth.user()?.name ?? '' } }}</span>
        <h1>{{ 'onboarding.title' | t }}</h1>
        <p class="lead">{{ 'onboarding.sub' | t }}</p>
        <ol class="steps">
          <li [class.done]="true"><span>1</span>{{ 'onboarding.stepExport' | t }}</li>
          <li [class.done]="(status()?.transactions ?? 0) > 0"><span>2</span>{{ 'onboarding.stepUpload' | t }}</li>
          <li [class.done]="status()?.completed"><span>3</span>{{ 'onboarding.stepDone' | t }}</li>
        </ol>
        <details class="howto glass">
          <summary><app-icon name="sparkles" [size]="16" /> {{ 'onboarding.howTo' | t }}</summary>
          <p>{{ 'onboarding.howToText' | t }}</p>
        </details>
      </section>

      <section class="card upload rise" style="animation-delay: .08s">
        <div class="coverage">
          <svg viewBox="0 0 120 120" class="ring" aria-hidden="true">
            <defs>
              <linearGradient id="ringGrad" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0" stop-color="#5ee7ff" /><stop offset=".55" stop-color="#8b7bff" /><stop offset="1" stop-color="#f6c86e" />
              </linearGradient>
            </defs>
            <circle cx="60" cy="60" r="50" class="track" />
            <circle cx="60" cy="60" r="50" class="value" [style.stroke-dashoffset]="dash()" />
          </svg>
          <div class="ring-label">
            <strong class="num">{{ status()?.coveredDays ?? 0 }}</strong>
            <span>{{ 'onboarding.of' | t }} {{ status()?.requiredDays ?? 90 }} {{ 'onboarding.days' | t }}</span>
          </div>
          <div class="cov-text">
            <span class="eyebrow">{{ 'onboarding.coverage' | t }}</span>
            @if (status()?.earliest) {
              <strong>{{ status()!.earliest | fdate }} → {{ status()!.latest | fdate }}</strong>
            }
            @if (status()?.completed) {
              <span class="ok"><app-icon name="circle-check" [size]="16" /> {{ 'onboarding.ready' | t }}</span>
            } @else {
              <span class="muted">{{ 'onboarding.missing' | t: { n: missing() } }}</span>
            }
          </div>
        </div>

        <app-dropzone (imported)="onImported($event)" />

        <p class="privacy"><app-icon name="lock" [size]="14" /> {{ 'onboarding.privacy' | t }}</p>

        <button class="btn btn-primary btn-block" [disabled]="!status()?.completed" (click)="finish()">
          {{ 'onboarding.goDashboard' | t }} <app-icon name="chevron-right" [size]="16" />
        </button>
      </section>
    </div>
  `,
  styles: `
    :host { display: block; min-height: 100dvh; padding: calc(16px + env(safe-area-inset-top)) clamp(14px, 4vw, 48px) 40px; max-width: 1240px; margin: 0 auto; }
    .bar { display: flex; justify-content: space-between; align-items: center; margin-bottom: clamp(20px, 5vh, 56px); }
    .right { display: flex; gap: 8px; align-items: center; }
    .wrap { display: grid; grid-template-columns: 1fr 1.05fr; gap: 40px; align-items: start; }
    h1 { font-size: clamp(30px, 4vw, 50px); line-height: 1.04; letter-spacing: -0.04em; margin: 10px 0 14px; }
    .lead { color: var(--ink-2); font-size: 16.5px; margin: 0 0 28px; max-width: 520px; }
    .steps { list-style: none; padding: 0; margin: 0 0 24px; display: flex; flex-direction: column; gap: 12px; }
    .steps li { display: flex; align-items: center; gap: 12px; color: var(--ink-2); font-weight: 600; }
    .steps span { display: grid; place-items: center; width: 30px; height: 30px; border-radius: 50%; font-size: 13px; border: 1px solid var(--line-strong); background: rgba(255,255,255,.05); }
    .steps li.done span { background: linear-gradient(135deg, #ffe3a3, var(--gold)); color: #1a1206; border-color: transparent; box-shadow: 0 0 18px -4px var(--gold); }
    .howto { padding: 14px 18px; border-radius: 18px; font-size: 14px; }
    .howto summary { cursor: pointer; display: flex; gap: 8px; align-items: center; font-weight: 600; list-style: none; }
    .howto p { color: var(--ink-2); margin: 10px 0 0; }
    .upload { display: flex; flex-direction: column; gap: 18px; padding: 26px; }
    .coverage { display: flex; align-items: center; gap: 18px; position: relative; }
    .ring { width: 108px; height: 108px; transform: rotate(-90deg); flex: none; }
    .ring circle { fill: none; stroke-width: 10; stroke-linecap: round; }
    .ring .track { stroke: rgba(255,255,255,.07); }
    .ring .value { stroke: url(#ringGrad); stroke-dasharray: 314.16; transition: stroke-dashoffset 1s var(--ease); filter: drop-shadow(0 0 6px rgba(139,123,255,.6)); }
    .ring-label { position: absolute; left: 0; width: 108px; display: flex; flex-direction: column; align-items: center; }
    .ring-label strong { font-size: 26px; }
    .ring-label span { font-size: 10.5px; color: var(--ink-3); }
    .cov-text { display: flex; flex-direction: column; gap: 4px; font-size: 14px; }
    .ok { color: var(--green); display: flex; gap: 6px; align-items: center; font-weight: 600; }
    .privacy { display: flex; gap: 8px; align-items: center; margin: 0; font-size: 12.5px; color: var(--ink-3); }
    @media (max-width: 960px) { .wrap { grid-template-columns: 1fr; gap: 22px; } .steps, .lead { margin-bottom: 16px; } }
  `,
})
export class Onboarding {
  protected readonly auth = inject(AuthService);
  private readonly api = inject(Api);
  private readonly router = inject(Router);
  protected readonly status = signal<OnboardingStatus | null>(null);
  protected readonly dash = computed(() => {
    const s = this.status();
    const pct = s ? Math.min(1, s.coveredDays / s.requiredDays) : 0;
    return 314.16 * (1 - pct);
  });
  protected readonly missing = computed(() => Math.max(0, (this.status()?.requiredDays ?? 90) - (this.status()?.coveredDays ?? 0)));

  constructor() {
    this.api.onboarding().subscribe((s) => this.status.set(s));
  }

  onImported(r: ImportResult) {
    this.status.set(r.onboarding);
    if (r.onboarding.completed) this.auth.patchUser({ onboardingCompleted: true });
  }

  finish() {
    this.auth.patchUser({ onboardingCompleted: true });
    void this.router.navigateByUrl('/dashboard');
  }
}
