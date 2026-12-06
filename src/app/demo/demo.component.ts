import { Component, TemplateRef, inject, signal, viewChild } from '@angular/core';
import { POSITIONS, ToastPosition, ToastService } from '../toast';

type DemoState = 'error' | 'warning' | 'info' | 'success';

const STATE_COPY: Record<DemoState, { title: string; description: string }> = {
  error: {
    title: 'Something Went Wrong',
    description: "We couldn't save your changes. Please check your connection and try again.",
  },
  warning: {
    title: 'Storage Almost Full',
    description: "You've used 90% of your storage. Upgrade your plan to keep uploading files.",
  },
  info: {
    title: 'New Update Available',
    description:
      'Version 2.0 is now available. Please update your app to continue using the latest features.',
  },
  success: {
    title: 'Changes Saved',
    description:
      'Changes saved successfully to the database. Please refresh the page to see the changes.',
  },
};

@Component({
  selector: 'app-demo',
  templateUrl: './demo.component.html',
  styleUrl: './demo.component.css',
})
export class DemoComponent {
  private readonly toast = inject(ToastService);
  private readonly flightCard = viewChild.required<TemplateRef<unknown>>('flightCard');

  private readonly viewDetails = {
    title: 'View Details',
    onClick: () => this.toast.info({ title: 'Opening UA13A' }),
  };

  protected readonly positions = POSITIONS;
  protected readonly position = signal<ToastPosition>('top-center');
  protected readonly activeState = signal<DemoState | null>(null);
  protected readonly states: DemoState[] = ['error', 'warning', 'info', 'success'];

  private stateToastId = '';

  // 1 + 5. Loading morphs into a rich card, or into "Payment Failed".
  protected book(shouldFail = false): void {
    this.toast.promise(this.bookFlight(shouldFail), {
      loading: { title: 'Booking Flight' },
      success: {
        title: 'Booking Confirmed',
        description: this.flightCard(),
        button: this.viewDetails,
      },
      error: {
        title: 'Payment Failed',
        description: 'Your card was declined. Please try another payment method.',
      },
      position: this.position(),
    });
  }

  // 2. A pill that expands, holds, and collapses on its own.
  protected saveChanges(): void {
    this.toast.success({ ...STATE_COPY.success, position: this.position() });
  }

  // 3. One toast, four states, swapped in place.
  protected showState(state: DemoState): void {
    this.activeState.set(state);
    this.stateToastId = this.toast[state]({
      ...STATE_COPY[state],
      id: this.stateToastId || undefined,
      position: this.position(),
    });
  }

  // 4. A button inside the expanded body.
  protected uploadFile(): void {
    const id: string = this.toast.action({
      title: 'File Uploaded',
      description: 'Your file has been uploaded. Share it with your team?',
      button: {
        title: 'Share Now',
        onClick: () => this.toast.success({ id, title: 'Link Copied' }),
      },
      position: this.position(),
    });
  }

  protected stack(): void {
    ['Saved to drafts', 'Link Copied', 'Profile updated'].forEach((title) =>
      this.toast.success({ title, position: this.position() }),
    );
  }

  protected expandLatest(): void {
    this.toast.expand();
  }

  protected collapseLatest(): void {
    this.toast.collapse();
  }

  protected clearAll(): void {
    this.toast.clear();
    this.stateToastId = '';
    this.activeState.set(null);
  }

  private bookFlight(shouldFail: boolean): Promise<void> {
    return new Promise((resolve, reject) =>
      setTimeout(() => (shouldFail ? reject(new Error('Card declined')) : resolve()), 1800),
    );
  }
}
