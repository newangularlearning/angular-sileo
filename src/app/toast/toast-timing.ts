import {
  AUTO_EXPAND_RATIO,
  COLLAPSE_LEAD_MS,
  DEFAULT_DURATION_MS,
  EXIT_WINDOW_RATIO,
} from './toast.tokens';
import { Autopilot, ToastState } from './toast.types';

export interface ToastSchedule {
  expandAt: number | null;
  collapseAt: number | null;
  leaveAt: number | null;
}

export interface ScheduleInput {
  state: ToastState;
  duration?: number | null;
  autopilot?: boolean | Autopilot;
  hasBody: boolean;
}

/** Works out when a toast should expand, collapse and start leaving (ms after it appears). */
export function scheduleFor(input: ScheduleInput): ToastSchedule {
  const duration = lifetimeOf(input);
  const autopilot = input.autopilot ?? true;
  const expandAt = input.hasBody ? expandDelay(autopilot, duration) : null;
  return {
    expandAt,
    collapseAt: expandAt === null ? null : collapseDelay(autopilot, duration),
    leaveAt: duration === null ? null : duration * (1 - EXIT_WINDOW_RATIO),
  };
}

/** Loading toasts wait for their promise, so they stay until something replaces them. */
export function lifetimeOf({ state, duration }: ScheduleInput): number | null {
  if (duration !== undefined) return duration;
  return state === 'loading' ? null : DEFAULT_DURATION_MS;
}

function expandDelay(autopilot: boolean | Autopilot, duration: number | null): number | null {
  if (autopilot === false) return null;
  if (typeof autopilot === 'object') return autopilot.expand;
  return (duration ?? DEFAULT_DURATION_MS) * AUTO_EXPAND_RATIO;
}

function collapseDelay(autopilot: boolean | Autopilot, duration: number | null): number | null {
  if (typeof autopilot === 'object') return autopilot.collapse;
  return duration === null ? null : duration - COLLAPSE_LEAD_MS;
}
