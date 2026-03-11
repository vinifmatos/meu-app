import { isPlatformBrowser } from '@angular/common';
import { inject, Injectable, NgZone, PLATFORM_ID } from '@angular/core';
import posthog from 'posthog-js';
import { ConfiguracaoService } from './configuracao.service';

@Injectable({
  providedIn: 'root',
})
export class PosthogService {
  private readonly ngZone = inject(NgZone);
  private readonly platformId = inject(PLATFORM_ID);
  private readonly configService = inject(ConfiguracaoService);

  init(): void {
    if (!isPlatformBrowser(this.platformId)) {
      return;
    }

    const config = this.configService.valor;
    if (!config || !config.posthogKey) {
      return;
    }

    this.ngZone.runOutsideAngular(() => {
      posthog.init(config.posthogKey as string, {
        api_host: config.posthogHost || 'https://app.posthog.com',
        person_profiles: 'identified_only',
        autocapture: true,
      });
    });
  }

  capture(event: string, properties?: any): void {
    if (isPlatformBrowser(this.platformId)) {
      posthog.capture(event, properties);
    }
  }

  identify(distinctId: string, userProperties?: any): void {
    if (isPlatformBrowser(this.platformId)) {
      posthog.identify(distinctId, userProperties);
    }
  }
}
