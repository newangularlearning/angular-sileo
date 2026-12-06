interface TimelineEvent {
  at: number;
  run: () => void;
  done: boolean;
}

/** Runs events at fixed delays and can pause, so hovering a toast freezes its countdown. */
export class ToastTimeline {
  private events: TimelineEvent[] = [];
  private elapsed = 0;
  private resumedAt: number | null = null;
  private timer: ReturnType<typeof setTimeout> | undefined;

  start(schedule: { at: number | null; run: () => void }[]): void {
    this.stop();
    this.events = schedule
      .filter((entry): entry is { at: number; run: () => void } => entry.at !== null)
      .map((entry) => ({ ...entry, done: false }))
      .sort((a, b) => a.at - b.at);
    this.resume();
  }

  pause(): void {
    if (this.resumedAt === null) return;
    this.elapsed += performance.now() - this.resumedAt;
    this.resumedAt = null;
    clearTimeout(this.timer);
  }

  resume(): void {
    if (this.resumedAt !== null) return;
    this.resumedAt = performance.now();
    this.scheduleNext();
  }

  stop(): void {
    clearTimeout(this.timer);
    this.events = [];
    this.elapsed = 0;
    this.resumedAt = null;
  }

  private scheduleNext(): void {
    const next = this.events.find((event) => !event.done);
    if (!next) return;
    this.timer = setTimeout(() => this.fire(next), Math.max(0, next.at - this.elapsed));
  }

  private fire(event: TimelineEvent): void {
    event.done = true;
    this.elapsed = event.at;
    this.resumedAt = performance.now();
    event.run();
    if (this.resumedAt !== null) this.scheduleNext();
  }
}
