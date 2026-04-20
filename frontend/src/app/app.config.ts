import { registerLocaleData } from '@angular/common';
import localePt from '@angular/common/locales/pt';
import {
  APP_INITIALIZER,
  ApplicationConfig,
  ErrorHandler,
  inject,
  LOCALE_ID,
  provideBrowserGlobalErrorListeners,
  provideZoneChangeDetection,
} from '@angular/core';
import { provideRouter, Router, withComponentInputBinding } from '@angular/router';

import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { provideAnimationsAsync } from '@angular/platform-browser/animations/async';
import { erroInterceptor } from '@core/interceptores/erro.interceptor';
import { authInterceptor } from '@core/interceptors/auth.interceptor';
import { ConfiguracaoService } from '@core/servicos/configuracao.service';
import { PosthogService } from '@core/servicos/posthog.service';
import { SimbolosService } from '@core/servicos/simbolos.service';
import { definePreset } from '@primeuix/themes';
import Aura from '@primeuix/themes/aura';
import { WebTracerProvider } from '@opentelemetry/sdk-trace-web';
import { BatchSpanProcessor } from '@opentelemetry/sdk-trace-base';
import { OTLPTraceExporter } from '@opentelemetry/exporter-trace-otlp-http';
import { registerInstrumentations } from '@opentelemetry/instrumentation';
import { getWebAutoInstrumentations } from '@opentelemetry/auto-instrumentations-web';
import { Resource } from '@opentelemetry/resources';
import { ATTR_SERVICE_NAME } from '@opentelemetry/semantic-conventions';
import { pt_BR } from 'primelocale/js/pt_BR.js';
import { ConfirmationService, MessageService } from 'primeng/api';
import { providePrimeNG } from 'primeng/config';
import { DialogService } from 'primeng/dynamicdialog';
import { routes } from './app.routes';

registerLocaleData(localePt, 'pt-BR');

const primengPreset = definePreset(Aura, {
  semantic: {
    primary: {
      50: '{blue.50}',
      100: '{blue.100}',
      200: '{blue.200}',
      300: '{blue.300}',
      400: '{blue.400}',
      500: '{blue.500}',
      600: '{blue.600}',
      700: '{blue.700}',
      800: '{blue.800}',
      900: '{blue.900}',
      950: '{blue.950}',
    },
  },
});

export const appConfig: ApplicationConfig = {
  providers: [
    provideZoneChangeDetection({ eventCoalescing: true }),
    provideRouter(routes, withComponentInputBinding()),
    provideHttpClient(withInterceptors([authInterceptor, erroInterceptor])),
    provideBrowserGlobalErrorListeners(),
    { provide: LOCALE_ID, useValue: 'pt-BR' },
    ConfiguracaoService,
    SimbolosService,
    PosthogService,
    {
      provide: APP_INITIALIZER,
      useFactory: () => {
        const config = inject(ConfiguracaoService);
        const simbolos = inject(SimbolosService);
        const posthog = inject(PosthogService);

        return async () => {
          await config.carregar();
          await simbolos.carregarSimbolos();

          const configVal = config.valor;
          if (configVal?.otelExporterOtlpEndpoint) {
            const provider = new WebTracerProvider({
              resource: new Resource({
                [ATTR_SERVICE_NAME]: configVal.otelServiceName || 'meu-app-frontend',
              }),
            });

            provider.addSpanProcessor(
              new BatchSpanProcessor(
                new OTLPTraceExporter({
                  url: configVal.otelExporterOtlpEndpoint,
                }),
              ),
            );

            provider.register();

            registerInstrumentations({
              instrumentations: [getWebAutoInstrumentations()],
            });
          }

          posthog.init();
        };
      },
      multi: true,
    },

    provideAnimationsAsync(),
    providePrimeNG({
      translation: pt_BR,
      theme: {
        preset: primengPreset,
        options: {
          prefix: 'p',
          darkModeSelector: '.p-dark',
          cssLayer: false,
        },
      },
    }),
    MessageService,
    ConfirmationService,
    DialogService,
  ],
};
