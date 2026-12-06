import { TOAST_HEIGHT, TOAST_WIDTH } from './toast.tokens';
import { ToastPosition } from './toast.types';

export type Align = 'left' | 'center' | 'right';

export interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface ToastLayout {
  head: Box;
  body: Box;
  totalHeight: number;
  /** 0 = pill only, 1 = fully expanded. */
  progress: number;
}

export interface LayoutInput {
  align: Align;
  expandsUp: boolean;
  headWidth: number;
  bodyHeight: number;
  bodyTarget: number;
}

export function alignOf(position: ToastPosition): Align {
  if (position.endsWith('left')) return 'left';
  if (position.endsWith('right')) return 'right';
  return 'center';
}

export function expandsUp(position: ToastPosition): boolean {
  return position.startsWith('bottom');
}

export function lerp(from: number, to: number, amount: number): number {
  return from + (to - from) * amount;
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function alignedX(align: Align, width: number): number {
  if (align === 'left') return 0;
  if (align === 'right') return TOAST_WIDTH - width;
  return (TOAST_WIDTH - width) / 2;
}

/**
 * Places the two shapes of the toast: the pill (head) and the wider body that grows out of it.
 * The body starts as wide as the pill and widens as it grows, which is what makes the neck pour.
 */
export function layoutShapes(input: LayoutInput): ToastLayout {
  const bodyHeight = Math.max(0, input.bodyHeight);
  const progress = input.bodyTarget > 0 ? clamp(bodyHeight / input.bodyTarget, 0, 1) : 0;
  const bodyWidth = lerp(input.headWidth, TOAST_WIDTH, progress);

  const headY = input.expandsUp ? bodyHeight : 0;
  const bodyY = input.expandsUp ? 0 : TOAST_HEIGHT;

  return {
    head: {
      x: alignedX(input.align, input.headWidth),
      y: headY,
      width: input.headWidth,
      height: TOAST_HEIGHT,
    },
    body: { x: alignedX(input.align, bodyWidth), y: bodyY, width: bodyWidth, height: bodyHeight },
    totalHeight: TOAST_HEIGHT + bodyHeight,
    progress,
  };
}
