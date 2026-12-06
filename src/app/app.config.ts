import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideToaster } from './toast';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideToaster({
      position: 'top-center',
      offset: { top: 150 },
      options: {
        fill: '#171717',
        roundness: 16,
        // Reel pacing: expand fast, hold, collapse, leave.
        duration: 5200,
        autopilot: { expand: 250, collapse: 3800 },
        styles: {
          title: 'toast-title-on-dark',
          description: 'toast-desc-on-dark',
          badge: 'toast-badge-on-dark',
          button: 'toast-button-on-dark',
        },
      },
    }),
  ],
};
