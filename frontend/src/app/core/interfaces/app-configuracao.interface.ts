export interface AppConfig {
  appName: string;
  version: string;
  apiVersion: string;
  environment: string;
  otelExporterOtlpEndpoint?: string;
  otelServiceName?: string;
  posthogKey?: string;
  posthogHost?: string;
}
