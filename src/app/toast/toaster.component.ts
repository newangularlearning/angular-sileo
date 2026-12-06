import { ChangeDetectionStrategy, Component, computed, effect, inject, input } from '@angular/core';
import { ToastComponent } from './toast.component';
import { ToastRecord, ToastStore } from './toast.store';
import { DEFAULT_OFFSET_PX, POSITIONS, TOASTER_CONFIG } from './toast.tokens';
import { ToastDefaults, ToastOffset, ToastPosition } from './toast.types';

/** Host for every toast. Place `<app-toaster />` once at the root of the app. */
@Component({
  selector: 'app-toaster',
  imports: [ToastComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './toaster.component.html',
  styleUrl: './toaster.component.css',
})
export class ToasterComponent {
  private readonly config = inject(TOASTER_CONFIG);
  private readonly store = inject(ToastStore);

  readonly position = input<ToastPosition>(this.config.position ?? 'top-right');
  readonly offset = input<number | ToastOffset>(this.config.offset ?? DEFAULT_OFFSET_PX);
  readonly options = input<ToastDefaults>(this.config.options ?? {});

  protected readonly padding = computed(() => {
    const offset = this.offset();
    const { top, right, bottom, left } =
      typeof offset === 'number'
        ? { top: offset, right: offset, bottom: offset, left: offset }
        : offset;
    return [top, right, bottom, left].map((side) => `${side ?? DEFAULT_OFFSET_PX}px`).join(' ');
  });

  protected readonly lanes = computed(() =>
    POSITIONS.map((position) => ({ position, toasts: this.laneFor(position) })).filter(
      (lane) => lane.toasts.length > 0,
    ),
  );

  constructor() {
    effect(() => this.store.defaultPosition.set(this.position()));
  }

  /** Newest toast sits closest to the anchored edge: on top for top lanes, at the bottom for bottom lanes. */
  private laneFor(position: ToastPosition): readonly ToastRecord[] {
    const toasts = this.store.byPosition().get(position) ?? [];
    return position.startsWith('top') ? [...toasts].reverse() : toasts;
  }
}
