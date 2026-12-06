import { Injectable, WritableSignal, computed, inject, signal } from '@angular/core';
import { TOASTER_CONFIG } from './toast.tokens';
import { ToastOptions, ToastPosition, ToastState } from './toast.types';

export interface ToastContent {
  options: ToastOptions;
  state: ToastState;
}

/** One live toast. The id is stable for its whole life, even when its content changes. */
export class ToastRecord {
  readonly content: WritableSignal<ToastContent>;
  readonly expanded = signal(false);
  readonly leaving = signal(false);

  constructor(
    readonly id: string,
    content: ToastContent,
  ) {
    this.content = signal(content);
  }
}

@Injectable({ providedIn: 'root' })
export class ToastStore {
  private nextId = 0;
  private readonly records = signal<readonly ToastRecord[]>([]);

  /** The toaster publishes its own position here so `clear(position)` matches what is on screen. */
  readonly defaultPosition = signal<ToastPosition>(inject(TOASTER_CONFIG).position ?? 'top-right');
  readonly toasts = this.records.asReadonly();

  readonly byPosition = computed(() => {
    const groups = new Map<ToastPosition, ToastRecord[]>();
    for (const record of this.records()) {
      const position = this.positionOf(record);
      groups.set(position, [...(groups.get(position) ?? []), record]);
    }
    return groups;
  });

  add(content: ToastContent): string {
    const wanted = content.options.id;
    const id = wanted && !this.find(wanted) ? wanted : `toast-${++this.nextId}`;
    this.records.update((all) => [...all, new ToastRecord(id, content)]);
    return id;
  }

  find(id: string): ToastRecord | undefined {
    return this.records().find((record) => record.id === id);
  }

  /** Swaps the content of a live toast. Returns false when it is gone or already leaving. */
  update(id: string, content: ToastContent): boolean {
    const record = this.find(id);
    if (!record || record.leaving()) return false;
    record.content.set(content);
    return true;
  }

  newestId(): string {
    return this.records().at(-1)?.id ?? '';
  }

  expand(id: string, expanded: boolean): void {
    this.find(id)?.expanded.set(expanded);
  }

  /** Starts the exit animation. The toast removes itself once it has finished. */
  leave(id: string): void {
    this.find(id)?.leaving.set(true);
  }

  leaveAll(position?: ToastPosition): void {
    for (const record of this.records()) {
      if (!position || this.positionOf(record) === position) record.leaving.set(true);
    }
  }

  remove(id: string): void {
    this.records.update((all) => all.filter((record) => record.id !== id));
  }

  positionOf(record: ToastRecord): ToastPosition {
    return record.content().options.position ?? this.defaultPosition();
  }
}
