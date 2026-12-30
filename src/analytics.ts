import { inject } from '@vercel/analytics';
import { injectSpeedInsights } from '@vercel/speed-insights';

export function startAnalytics(): void {
  inject();
  injectSpeedInsights();
}
