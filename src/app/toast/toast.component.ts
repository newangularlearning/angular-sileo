import { NgTemplateOutlet } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  ViewEncapsulation,
  afterNextRender,
  computed,
  effect,
  inject,
  input,
  linkedSignal,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { ToastIconComponent } from './toast-icon.component';
import { alignOf, clamp, expandsUp, layoutShapes } from './toast-geometry';
import { SpringLoop, SpringValue, prefersReducedMotion } from './toast-motion';
import { ToastTimeline } from './toast-timeline';
import { scheduleFor } from './toast-timing';
import { ToastRecord, ToastStore, ToastContent } from './toast.store';
import {
  BLUR_RATIO,
  COLLAPSE_SPRING,
  DEFAULT_FILL,
  DEFAULT_ROUNDNESS,
  ENTER_MS,
  EXPAND_SPRING,
  LEAVE_MS,
  MIN_EXPAND_RATIO,
  STACK_GAP_PX,
  SWAP_COLLAPSE_MS,
  SWIPE_DISMISS_PX,
  SWIPE_MAX_PX,
  TOAST_HEIGHT,
  TOAST_WIDTH,
} from './toast.tokens';
import { SpringConfig } from './toast.tokens';
import { ToastDefaults, ToastStyles } from './toast.types';

let nextFilterId = 0;

@Component({
  selector: 'app-toast',
  imports: [NgTemplateOutlet, ToastIconComponent],
  templateUrl: './toast.component.html',
  styleUrl: './toast.component.css',
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'toast',
    role: 'status',
    '[class]': 'stateClass()',
    '[class.is-ready]': 'ready()',
    '[class.is-dragging]': 'dragging',
    '[style.height.px]': 'layout().totalHeight',
    '(pointerenter)': 'hovered = true; syncEngagement()',
    '(pointerleave)': 'hovered = false; syncEngagement()',
    '(focusin)': 'focused = true; syncEngagement()',
    '(focusout)': 'focused = false; syncEngagement()',
    '(pointerdown)': 'startSwipe($event)',
    '(pointermove)': 'moveSwipe($event)',
    '(pointerup)': 'endSwipe($event)',
    '(pointercancel)': 'endSwipe($event)',
  },
})
export class ToastComponent {
  readonly toast = input.required<ToastRecord>();
  readonly defaults = input<ToastDefaults>({});

  private readonly store = inject(ToastStore);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly destroyRef = inject(DestroyRef);
  private readonly headContent = viewChild.required<ElementRef<HTMLElement>>('headContent');
  private readonly bodyContent = viewChild.required<ElementRef<HTMLElement>>('bodyContent');

  private readonly reducedMotion = prefersReducedMotion();
  private readonly timeline = new ToastTimeline();
  private readonly headSpring = new SpringValue(0, EXPAND_SPRING);
  private readonly bodySpring = new SpringValue(0, EXPAND_SPRING);
  private readonly dragSpring = new SpringValue(0, EXPAND_SPRING);
  private readonly loop = new SpringLoop(() => this.publishSprings());
  private swapTimer: ReturnType<typeof setTimeout> | undefined;
  private headMeasured = false;
  private exiting = false;
  private swipe: { pointerId: number; startY: number } | null = null;

  protected hovered = false;
  protected focused = false;
  protected dragging = false;

  /** What the toast currently shows. It trails the store while a state swap plays out. */
  protected readonly view = linkedSignal<ToastRecord, ToastContent>({
    source: this.toast,
    computation: (record) => untracked(record.content),
  });
  protected readonly ready = signal(false);
  protected readonly headVisible = signal(true);
  protected readonly filterId = `toast-goo-${nextFilterId++}`;

  private readonly headWidth = signal(0);
  private readonly bodyHeight = signal(0);
  private readonly bodyContentHeight = signal(0);
  protected readonly dragY = signal(0);

  protected readonly options = computed(() => this.view().options);
  protected readonly state = computed(() => this.view().state);
  protected readonly stateClass = computed(() => `toast-state-${this.state()}`);
  protected readonly position = computed(() => this.store.positionOf(this.toast()));
  protected readonly expanded = computed(() => this.toast().expanded());

  protected readonly fill = computed(
    () => this.options().fill ?? this.defaults().fill ?? DEFAULT_FILL,
  );
  protected readonly roundness = computed(
    () => this.options().roundness ?? this.defaults().roundness ?? DEFAULT_ROUNDNESS,
  );
  protected readonly styles = computed(() =>
    mergeStyles(this.defaults().styles, this.options().styles),
  );
  protected readonly gooFilter = computed(() =>
    this.reducedMotion ? null : `url(#${this.filterId})`,
  );
  protected readonly blur = computed(() => this.roundness() * BLUR_RATIO);

  protected readonly description = computed(() => this.options().description);
  protected readonly descriptionText = computed(() => {
    const description = this.description();
    return typeof description === 'string' ? description : null;
  });
  protected readonly descriptionTemplate = computed(() => {
    const description = this.description();
    return typeof description === 'object' ? description : null;
  });
  protected readonly iconText = computed(() => {
    const icon = this.options().icon;
    return typeof icon === 'string' ? icon : null;
  });
  protected readonly iconTemplate = computed(() => {
    const icon = this.options().icon;
    return typeof icon === 'object' ? icon : null;
  });

  /** A global default duration never applies to loading, which waits for its promise. */
  private readonly duration = computed(
    () =>
      this.options().duration ??
      (this.state() === 'loading' ? undefined : this.defaults().duration),
  );
  private readonly autopilot = computed(
    () => this.options().autopilot ?? this.defaults().autopilot,
  );
  private readonly hasBody = computed(() => !!this.description() || !!this.options().button);
  private readonly bodyTarget = computed(() =>
    this.hasBody() ? Math.max(this.bodyContentHeight(), (MIN_EXPAND_RATIO - 1) * TOAST_HEIGHT) : 0,
  );

  protected readonly layout = computed(() =>
    layoutShapes({
      align: alignOf(this.position()),
      expandsUp: expandsUp(this.position()),
      headWidth: this.headWidth(),
      bodyHeight: this.bodyHeight(),
      bodyTarget: this.bodyTarget(),
    }),
  );
  protected readonly bodyOpacity = computed(() =>
    clamp((this.layout().progress - 0.35) / 0.5, 0, 1),
  );
  protected readonly surfaceOpacity = computed(
    () => 1 - Math.abs(this.dragY()) / (SWIPE_MAX_PX * 2),
  );
  protected readonly cornerRadius = computed(() => Math.min(this.roundness(), TOAST_HEIGHT / 2));
  protected readonly bodyRadius = computed(() =>
    Math.min(this.roundness(), this.layout().body.height / 2, this.layout().body.width / 2),
  );

  constructor() {
    this.loop.add(this.headSpring, this.bodySpring, this.dragSpring);
    this.destroyRef.onDestroy(() => this.dispose());

    effect(() => {
      const next = this.toast().content();
      untracked(() => next !== this.view() && this.swapTo(next));
    });
    effect(() => {
      this.expanded();
      this.bodyTarget();
      untracked(() => this.retargetBody());
    });
    effect(() => {
      if (this.toast().leaving()) untracked(() => this.exit());
    });

    afterNextRender(() => this.appear());
  }

  protected runButton(): void {
    this.options().button?.onClick();
  }

  private measureHead(): void {
    const width = Math.min(TOAST_WIDTH, this.headContent().nativeElement.offsetWidth);
    const animate = this.headMeasured && !this.reducedMotion;
    this.headMeasured = true;
    this.moveSpring(this.headSpring, width, EXPAND_SPRING, animate);
  }

  private measureBody(): void {
    this.bodyContentHeight.set(this.bodyContent().nativeElement.offsetHeight);
  }

  protected syncEngagement(): void {
    const engaged = this.hovered || this.focused || this.dragging;
    if (engaged) this.timeline.pause();
    else this.timeline.resume();
    if (this.autopilot() === false) {
      this.store.expand(this.toast().id, engaged && this.hasBody());
    }
  }

  protected startSwipe(event: PointerEvent): void {
    if ((event.target as Element).closest('button')) return;
    this.swipe = { pointerId: event.pointerId, startY: event.clientY };
    this.dragging = true;
    this.host.setPointerCapture(event.pointerId);
    this.syncEngagement();
  }

  protected moveSwipe(event: PointerEvent): void {
    if (this.swipe?.pointerId !== event.pointerId) return;
    this.dragSpring.snapTo(this.followPointer(event.clientY - this.swipe.startY));
    this.publishSprings();
  }

  protected endSwipe(event: PointerEvent): void {
    if (this.swipe?.pointerId !== event.pointerId) return;
    const travel = this.travelTowardEdge(event.clientY - this.swipe.startY);
    this.swipe = null;
    this.dragging = false;
    if (travel > SWIPE_DISMISS_PX) return this.store.leave(this.toast().id);
    this.moveSpring(this.dragSpring, 0, EXPAND_SPRING);
    this.syncEngagement();
  }

  /** Follows the pointer toward the anchored edge, and resists when pulled the other way. */
  private followPointer(deltaY: number): number {
    const toward = this.travelTowardEdge(deltaY);
    const resisted = toward > 0 ? Math.min(toward, SWIPE_MAX_PX) : toward * 0.25;
    return expandsUp(this.position()) ? resisted : -resisted;
  }

  private travelTowardEdge(deltaY: number): number {
    return expandsUp(this.position()) ? deltaY : -deltaY;
  }

  private appear(): void {
    this.measureHead();
    this.measureBody();
    this.observeSize(this.headContent().nativeElement, () => this.measureHead());
    this.observeSize(this.bodyContent().nativeElement, () => this.measureBody());
    this.ready.set(true);
    this.playEnter();
    this.startTimeline();
  }

  private observeSize(element: Element, onResize: () => void): void {
    const observer = new ResizeObserver(onResize);
    observer.observe(element);
    this.destroyRef.onDestroy(() => observer.disconnect());
  }

  private startTimeline(): void {
    const toast = this.toast();
    const schedule = scheduleFor({
      state: this.state(),
      duration: this.duration(),
      autopilot: this.autopilot(),
      hasBody: this.hasBody(),
    });
    this.timeline.start([
      { at: schedule.expandAt, run: () => this.store.expand(toast.id, true) },
      { at: schedule.collapseAt, run: () => this.store.expand(toast.id, false) },
      { at: schedule.leaveAt, run: () => this.store.leave(toast.id) },
    ]);
    if (this.hovered || this.focused || this.dragging) this.timeline.pause();
  }

  /** Same toast, new content: fade the header, fold the body away, then pour the new state in. */
  private swapTo(next: ToastContent): void {
    clearTimeout(this.swapTimer);
    this.timeline.stop();
    this.store.expand(this.toast().id, false);
    this.headVisible.set(false);
    this.swapTimer = setTimeout(
      () => this.showSwapped(next),
      this.reducedMotion ? 0 : SWAP_COLLAPSE_MS,
    );
  }

  private showSwapped(next: ToastContent): void {
    this.view.set(next);
    this.headVisible.set(true);
    this.startTimeline();
  }

  private retargetBody(): void {
    const open = this.expanded() && this.hasBody();
    this.moveSpring(
      this.bodySpring,
      open ? this.bodyTarget() : 0,
      open ? EXPAND_SPRING : COLLAPSE_SPRING,
    );
  }

  private moveSpring(
    spring: SpringValue,
    target: number,
    config: SpringConfig,
    animate = true,
  ): void {
    if (this.reducedMotion || !animate) {
      spring.snapTo(target);
      this.publishSprings();
      return;
    }
    spring.moveTo(target, config);
    this.loop.wake();
  }

  private publishSprings(): void {
    this.headWidth.set(this.headSpring.value);
    this.bodyHeight.set(this.bodySpring.value);
    this.dragY.set(this.dragSpring.value);
  }

  /**
   * Enter and exit slide the toast while its layout box grows or shrinks by the same amount,
   * so neighbours are pushed apart by a spring-like gap and nothing overlaps.
   */
  private playEnter(): void {
    const duration = this.reducedMotion ? 150 : ENTER_MS;
    this.host.animate([{ opacity: 0 }, { opacity: 1 }], {
      duration: duration / 2,
      easing: 'ease-out',
    });
    if (this.reducedMotion) return;
    this.host.animate(
      [
        {
          height: '0px',
          marginBottom: `${-STACK_GAP_PX}px`,
          transform: this.slideOffset(TOAST_HEIGHT),
        },
      ],
      { duration, easing: 'cubic-bezier(0.34, 1.56, 0.64, 1)' },
    );
  }

  private exit(): void {
    if (this.exiting) return;
    this.exiting = true;
    this.timeline.stop();
    const duration = this.reducedMotion ? 150 : LEAVE_MS;
    const height = this.host.offsetHeight;
    const fade = this.host.animate([{ opacity: 1 }, { opacity: 0 }], {
      duration: duration * 0.7,
      fill: 'forwards',
    });
    const collapse = this.reducedMotion
      ? null
      : this.host.animate(
          [
            { height: `${height}px`, marginBottom: '0px', transform: 'none' },
            {
              height: '0px',
              marginBottom: `${-STACK_GAP_PX}px`,
              transform: this.slideOffset(height),
            },
          ],
          { duration, easing: 'cubic-bezier(0.5, 0, 0.75, 0)', fill: 'forwards' },
        );
    Promise.all([fade.finished, collapse?.finished]).then(() => this.store.remove(this.toast().id));
  }

  /** Top lanes slide up out of view; bottom lanes just follow the shrinking box downward. */
  private slideOffset(distance: number): string {
    return expandsUp(this.position()) ? 'none' : `translateY(${-distance}px)`;
  }

  private dispose(): void {
    clearTimeout(this.swapTimer);
    this.timeline.stop();
    this.loop.stop();
  }
}

function mergeStyles(base: ToastStyles = {}, own: ToastStyles = {}): Required<ToastStyles> {
  const join = (key: keyof ToastStyles) => [base[key], own[key]].filter(Boolean).join(' ');
  return {
    title: join('title'),
    description: join('description'),
    badge: join('badge'),
    button: join('button'),
  };
}
