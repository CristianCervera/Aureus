import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { ConfirmDialog } from './shared/confirm';
import { ToastsComponent } from './shared/toasts';
import { Pwa } from './core/pwa.service';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, ToastsComponent, ConfirmDialog],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<router-outlet /><app-toasts /><app-confirm />`,
})
export class App {
  // Created at start-up so the install prompt and update events are not missed.
  protected readonly pwa = inject(Pwa);
}
