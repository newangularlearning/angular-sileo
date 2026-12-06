import { TemplateRef } from '@angular/core';

export type ToastState = 'loading' | 'success' | 'error' | 'warning' | 'info' | 'action';

export type ToastPosition =
  'top-left' | 'top-center' | 'top-right' | 'bottom-left' | 'bottom-center' | 'bottom-right';

export interface ToastButton {
  title: string;
  onClick: () => void;
}

export interface ToastStyles {
  title?: string;
  description?: string;
  badge?: string;
  button?: string;
}

export interface Autopilot {
  expand: number;
  collapse: number;
}

export interface ToastOptions {
  /** Pass an existing id to update that toast in place instead of creating a new one. */
  id?: string;
  title: string;
  description?: string | TemplateRef<unknown>;
  position?: ToastPosition;
  /** Milliseconds before the toast leaves. `null` keeps it until dismissed. Default 6000. */
  duration?: number | null;
  icon?: TemplateRef<unknown> | string | null;
  fill?: string;
  styles?: ToastStyles;
  roundness?: number;
  autopilot?: boolean | Autopilot;
  button?: ToastButton;
  type?: ToastState;
}

export interface ToastPromiseOptions<T> {
  loading: ToastOptions;
  success: ToastOptions | ((data: T) => ToastOptions);
  error: ToastOptions | ((error: unknown) => ToastOptions);
  action?: ToastOptions | ((data: T) => ToastOptions);
  position?: ToastPosition;
}

/** Global defaults a toaster applies to every toast it hosts. */
export type ToastDefaults = Pick<
  ToastOptions,
  'fill' | 'roundness' | 'styles' | 'duration' | 'autopilot'
>;

export interface ToastOffset {
  top?: number;
  right?: number;
  bottom?: number;
  left?: number;
}

export interface ToasterConfig {
  position?: ToastPosition;
  /** Gap from the screen edges, in px. A single number applies to all four sides. */
  offset?: number | ToastOffset;
  options?: ToastDefaults;
}
