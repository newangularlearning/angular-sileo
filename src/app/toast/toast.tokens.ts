import { InjectionToken } from '@angular/core';
import { ToasterConfig, ToastPosition } from './toast.types';

export interface SpringConfig {
  /** Seconds a spring takes to feel settled. */
  duration: number;
  /** 0 = no overshoot, higher = bouncier. */
  bounce: number;
}

export const EXPAND_SPRING: SpringConfig = { duration: 0.6, bounce: 0.25 };
export const COLLAPSE_SPRING: SpringConfig = { duration: 0.6, bounce: 0 };

export const ENTER_MS = 600;
export const LEAVE_MS = 600;
export const SWAP_COLLAPSE_MS = 200;
export const EXIT_WINDOW_RATIO = 0.1;

export const DEFAULT_DURATION_MS = 6000;
export const COLLAPSE_LEAD_MS = 2000;
export const AUTO_EXPAND_RATIO = 0.025;

export const TOAST_WIDTH = 350;
export const TOAST_HEIGHT = 40;
export const PILL_PADDING = 10;
export const MIN_EXPAND_RATIO = 2.25;
export const BLUR_RATIO = 0.5;
export const DEFAULT_ROUNDNESS = 16;
export const DEFAULT_FILL = '#FFFFFF';

export const SWIPE_DISMISS_PX = 48;
export const SWIPE_MAX_PX = 96;

export const POSITIONS: readonly ToastPosition[] = [
  'top-left',
  'top-center',
  'top-right',
  'bottom-left',
  'bottom-center',
  'bottom-right',
];

export const TOASTER_CONFIG = new InjectionToken<ToasterConfig>('TOASTER_CONFIG', {
  factory: () => ({}),
});

export const STACK_GAP_PX = 10;
export const DEFAULT_OFFSET_PX = 16;
