import { DestroyRef, Injectable, computed, inject, signal } from '@angular/core';
import { SwUpdate, type VersionReadyEvent } from '@angular/service-worker';
import { filter } from 'rxjs';
import { Confirm } from '../shared/confirm';
import { I18n } from './i18n/i18n.service';

/** The non-standard event Chromium browsers fire when the app can be installed. */
interface BeforeInstallPromptEvent extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

/** Install prompt and update handling for the progressive web app. */
@Injectable({ providedIn: 'root' })
export class Pwa {
  private readonly sw = inject(SwUpdate);
  private readonly confirm = inject(Confirm);
  private readonly i18n = inject(I18n);

  private readonly deferred = signal<BeforeInstallPromptEvent | null>(null);
  readonly installed = signal(Pwa.runningStandalone());
  /** Chrome, Edge, Samsung Internet… offered an install prompt. */
  readonly canInstall = computed(() => !!this.deferred() && !this.installed());
  /** Safari on iPhone/iPad has no prompt: the user adds it from the Share menu. */
  readonly iosManual = computed(() => !this.installed() && !this.deferred() && Pwa.isIos());

  constructor() {
    const onPrompt = (e: Event) => {
      e.preventDefault(); // keep it for our own button instead of the browser's mini-infobar
      this.deferred.set(e as BeforeInstallPromptEvent);
    };
    const onInstalled = () => {
      this.deferred.set(null);
      this.installed.set(true);
    };
    window.addEventListener('beforeinstallprompt', onPrompt);
    window.addEventListener('appinstalled', onInstalled);
    inject(DestroyRef).onDestroy(() => {
      window.removeEventListener('beforeinstallprompt', onPrompt);
      window.removeEventListener('appinstalled', onInstalled);
    });

    if (this.sw.isEnabled) {
      this.sw.versionUpdates
        .pipe(filter((e): e is VersionReadyEvent => e.type === 'VERSION_READY'))
        .subscribe(async () => {
          if (await this.confirm.ask(this.i18n.t('pwa.updateReady'), false)) location.reload();
        });
      // A broken cache can't be repaired in place: start from the network.
      this.sw.unrecoverable.subscribe(() => location.reload());
    }
  }

  async install() {
    const e = this.deferred();
    if (!e) return;
    await e.prompt();
    const { outcome } = await e.userChoice;
    this.deferred.set(null); // a prompt can only be used once
    if (outcome === 'accepted') this.installed.set(true);
  }

  private static runningStandalone(): boolean {
    return window.matchMedia?.('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true;
  }

  private static isIos(): boolean {
    const ua = navigator.userAgent;
    return /iPad|iPhone|iPod/.test(ua) || (ua.includes('Macintosh') && navigator.maxTouchPoints > 1);
  }
}
