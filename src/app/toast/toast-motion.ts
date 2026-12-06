import { SpringConfig } from './toast.tokens';

const SUBSTEP_SECONDS = 1 / 240;
const MAX_FRAME_SECONDS = 1 / 20;
const REST_DISTANCE = 0.02;
const REST_SPEED = 0.05;

export function prefersReducedMotion(): boolean {
  return globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
}

/**
 * One number that chases a target like a damped spring.
 * `duration` sets the stiffness, `bounce` sets how much it overshoots (0 = none).
 */
export class SpringValue {
  value: number;
  private target: number;
  private velocity = 0;
  private stiffness = 0;
  private damping = 0;

  constructor(initial: number, config: SpringConfig) {
    this.value = this.target = initial;
    this.configure(config);
  }

  get resting(): boolean {
    return (
      Math.abs(this.target - this.value) < REST_DISTANCE && Math.abs(this.velocity) < REST_SPEED
    );
  }

  /** Aim at a new target. Current speed carries over, so retargeting mid-flight stays smooth. */
  moveTo(target: number, config: SpringConfig): void {
    this.configure(config);
    this.target = target;
  }

  snapTo(target: number): void {
    this.value = this.target = target;
    this.velocity = 0;
  }

  step(seconds: number): void {
    let remaining = Math.min(seconds, MAX_FRAME_SECONDS);
    while (remaining > 0) {
      const dt = Math.min(SUBSTEP_SECONDS, remaining);
      const pull = this.stiffness * (this.target - this.value);
      this.velocity += (pull - this.damping * this.velocity) * dt;
      this.value += this.velocity * dt;
      remaining -= dt;
    }
    if (this.resting) this.snapTo(this.target);
  }

  private configure({ duration, bounce }: SpringConfig): void {
    const angularFrequency = (2 * Math.PI) / duration;
    this.stiffness = angularFrequency ** 2;
    this.damping = 2 * (1 - bounce) * angularFrequency;
  }
}

/** Drives a set of springs from one requestAnimationFrame loop that sleeps when all are at rest. */
export class SpringLoop {
  private frame = 0;
  private lastTime = 0;
  private readonly springs: SpringValue[] = [];

  constructor(private readonly onFrame: () => void) {}

  add(...springs: SpringValue[]): void {
    this.springs.push(...springs);
  }

  /** Call after changing a spring's target so the loop wakes up. */
  wake(): void {
    if (this.frame) return;
    this.lastTime = performance.now();
    this.frame = requestAnimationFrame((time) => this.tick(time));
  }

  stop(): void {
    cancelAnimationFrame(this.frame);
    this.frame = 0;
  }

  private tick(time: number): void {
    const seconds = (time - this.lastTime) / 1000;
    this.lastTime = time;
    this.springs.forEach((spring) => spring.step(seconds));
    this.onFrame();
    const settled = this.springs.every((spring) => spring.resting);
    this.frame = settled ? 0 : requestAnimationFrame((next) => this.tick(next));
  }
}
