import { ChangeDetectionStrategy, Component, input } from '@angular/core';

let seq = 0;

@Component({
  selector: 'app-logo',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <span class="mark">
      <svg viewBox="0 0 64 64" [attr.width]="size()" [attr.height]="size()" aria-hidden="true">
        <defs>
          <linearGradient [attr.id]="gid" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stop-color="#ffe9b8" /><stop offset=".5" stop-color="#f6c86e" /><stop offset="1" stop-color="#d4882a" />
          </linearGradient>
        </defs>
        <path d="M32 9 52 54h-9.4l-4-9.6H25.4l-4 9.6H12L32 9Zm0 14.8-4 11.4h8l-4-11.4Z" [attr.fill]="'url(#' + gid + ')'" />
      </svg>
    </span>
    @if (withText()) {
      <span class="word">Aureus</span>
    }
  `,
  styles: `
    :host { display: inline-flex; align-items: center; gap: 10px; }
    .mark {
      display: grid; place-items: center; width: 40px; height: 40px; border-radius: 13px;
      background: linear-gradient(160deg, rgba(255,255,255,.16), rgba(255,255,255,.03));
      border: 1px solid rgba(255,255,255,.16);
      box-shadow: inset 0 1px 0 rgba(255,255,255,.3), 0 8px 24px -8px rgba(246,200,110,.45);
    }
    .word { font-weight: 700; font-size: 19px; letter-spacing: -0.02em; }
  `,
})
export class Logo {
  readonly size = input(24);
  readonly withText = input(true);
  protected readonly gid = `lg-gold-${++seq}`;
}
