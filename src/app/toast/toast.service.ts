import { Injectable, inject } from '@angular/core';
import { ToastContent, ToastStore } from './toast.store';
import { ToastOptions, ToastPosition, ToastPromiseOptions, ToastState } from './toast.types';

type Resolvable<I, O> = O | ((input: I) => O);

@Injectable({ providedIn: 'root' })
export class ToastService {
  private readonly store = inject(ToastStore);

  success(options: ToastOptions): string {
    return this.present(options, 'success');
  }

  error(options: ToastOptions): string {
    return this.present(options, 'error');
  }

  warning(options: ToastOptions): string {
    return this.present(options, 'warning');
  }

  info(options: ToastOptions): string {
    return this.present(options, 'info');
  }

  action(options: ToastOptions): string {
    if (!options.button) throw new Error('toast.action() needs a button.');
    return this.present(options, 'action');
  }

  show(options: ToastOptions): string {
    return this.present(options, options.type ?? 'success');
  }

  /** Follows a promise on a single toast: loading, then success or error in place. */
  promise<T>(promise: Promise<T>, options: ToastPromiseOptions<T>): Promise<T> {
    const position = options.position ?? options.loading.position;
    const id = this.present({ ...options.loading, position }, 'loading');
    const settle = (next: ToastOptions, state: ToastState) =>
      this.store.update(
        id,
        this.contentFor({ ...next, position: next.position ?? position }, state),
      );

    promise.then(
      (value) => {
        if (options.action) settle(resolve(options.action, value), 'action');
        else settle(resolve(options.success, value), 'success');
      },
      (reason) => settle(resolve(options.error, reason), 'error'),
    );
    return promise;
  }

  /** Expands a toast right now, ignoring its autopilot schedule. Defaults to the newest toast. */
  expand(id = this.store.newestId()): void {
    this.store.expand(id, true);
  }

  /** Collapses a toast back to its pill right now. Defaults to the newest toast. */
  collapse(id = this.store.newestId()): void {
    this.store.expand(id, false);
  }

  dismiss(id: string): void {
    this.store.leave(id);
  }

  clear(position?: ToastPosition): void {
    this.store.leaveAll(position);
  }

  private present(options: ToastOptions, state: ToastState): string {
    const content = this.contentFor(options, state);
    if (options.id && this.store.update(options.id, content)) return options.id;
    return this.store.add(content);
  }

  private contentFor(options: ToastOptions, state: ToastState): ToastContent {
    return { options, state };
  }
}

function resolve<I, O>(value: Resolvable<I, O>, input: I): O {
  return typeof value === 'function' ? (value as (input: I) => O)(input) : value;
}
