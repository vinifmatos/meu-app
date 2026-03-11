export interface AppConfig {
  appName: string;
  version: string;
  apiVersion: string;
  environment: string;
  sentryDsn?: string;
  posthogKey?: string;
  posthogHost?: string;
}
