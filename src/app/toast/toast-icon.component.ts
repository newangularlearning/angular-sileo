import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { ToastState } from './toast.types';

@Component({
  selector: 'app-toast-icon',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <svg
      viewBox="0 0 24 24"
      width="16"
      height="16"
      fill="none"
      stroke="currentColor"
      stroke-width="2.2"
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden="true"
    >
      @switch (state()) {
        @case ('success') {
          <path d="M5 12.5l4.5 4.5L19 7.5" />
        }
        @case ('error') {
          <path d="M6.5 6.5l11 11M17.5 6.5l-11 11" />
        }
        @case ('warning') {
          <path d="M12 6.5v7" />
          <circle cx="12" cy="17.5" r="0.6" fill="currentColor" />
        }
        @case ('info') {
          <path d="M12 5.5l7 12H5z" />
        }
        @case ('action') {
          <path d="M7 3.5h7l4 4v13H7z" />
          <path d="M14 3.5v4h4M9.5 12.5h5M9.5 16h5" />
        }
        @case ('loading') {
          <path class="toast-spinner" d="M12 4a8 8 0 1 0 8 8" />
        }
      }
    </svg>
  `,
  styles: `
    :host {
      display: inline-flex;
    }
    .toast-spinner {
      transform-origin: 12px 12px;
      animation: spin 0.9s linear infinite;
    }
    @keyframes spin {
      to {
        transform: rotate(360deg);
      }
    }
    @media (prefers-reduced-motion: reduce) {
      .toast-spinner {
        animation-duration: 2.4s;
      }
    }
  `,
})
export class ToastIconComponent {
  readonly state = input.required<ToastState>();
}
