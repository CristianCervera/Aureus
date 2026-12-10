import { ChangeDetectionStrategy, Component } from '@angular/core';
import { TranslatePipe } from '../../core/i18n/translate.pipe';
import { Icon } from '../../shared/icon';

@Component({
  selector: 'app-auth-hero',
  imports: [TranslatePipe, Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'hero' },
  template: `
    <span class="eyebrow">Aureus · Personal finance OS</span>
    <h1><span class="gold-text">Aureus.</span><br />{{ 'app.tagline' | t }}</h1>
    <p class="lead">{{ 'onboarding.sub' | t }}</p>
    <ul class="claims">
      <li><span class="ic"><app-icon name="lock" [size]="16" /></span>{{ 'auth.secure1' | t }}</li>
      <li><span class="ic"><app-icon name="shield-check" [size]="16" /></span>{{ 'auth.secure2' | t }}</li>
      <li><span class="ic"><app-icon name="fingerprint" [size]="16" /></span>{{ 'auth.secure3' | t }}</li>
    </ul>
    <div class="preview glass" aria-hidden="true">
      <div class="row">
        <div>
          <div class="eyebrow">{{ 'dashboard.net' | t }}</div>
          <div class="big num gold-text">+ 4.820,35 €</div>
        </div>
        <span class="chip" style="color: var(--green)"><app-icon name="trending-up" [size]="13" /> 12,4 %</span>
      </div>
      <div class="bars">
        @for (h of bars; track $index) { <span [style.height.%]="h"></span> }
      </div>
    </div>
  `,
  styles: `
    :host { display: flex; flex-direction: column; gap: 28px; }
    h1 { margin: 0; font-size: clamp(38px, 5vw, 64px); line-height: 1.02; letter-spacing: -0.045em; font-weight: 750; }
    .lead { margin: 0; font-size: 17px; color: var(--ink-2); max-width: 460px; }
    .claims { list-style: none; padding: 0; margin: 0; display: flex; flex-direction: column; gap: 10px; }
    .claims li { display: flex; align-items: center; gap: 12px; font-size: 14px; color: var(--ink-2); }
    .ic { display: grid; place-items: center; width: 34px; height: 34px; border-radius: 11px; color: var(--gold-2); background: rgba(246,200,110,.09); border: 1px solid rgba(246,200,110,.22); }
    .preview { padding: 18px; max-width: 440px; transform: rotate(-2deg); animation: float 8s ease-in-out infinite; }
    .row { display: flex; justify-content: space-between; align-items: flex-end; }
    .big { font-size: 30px; font-weight: 700; }
    .bars { display: flex; align-items: flex-end; gap: 6px; height: 64px; margin-top: 14px; }
    .bars span { flex: 1; border-radius: 6px 6px 2px 2px; background: linear-gradient(180deg, var(--cyan), rgba(94,231,255,.12)); }
    .bars span:nth-child(even) { background: linear-gradient(180deg, var(--gold), rgba(246,200,110,.12)); }
    @keyframes float { 50% { transform: rotate(-2deg) translateY(-10px); } }
    @media (max-width: 960px) {
      :host { gap: 10px; }
      h1 { font-size: 32px; }
      .lead, .claims, .preview { display: none; }
    }
  `,
})
export class AuthHero {
  protected readonly bars = [38, 62, 45, 80, 55, 92, 48, 70, 60, 86, 52, 74];
}
