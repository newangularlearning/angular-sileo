import { ToastTimeline } from './toast-timeline';

describe('ToastTimeline', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('runs events in order and skips null delays', () => {
    const calls: string[] = [];
    new ToastTimeline().start([
      { at: 200, run: () => calls.push('b') },
      { at: 100, run: () => calls.push('a') },
      { at: null, run: () => calls.push('never') },
    ]);
    vi.advanceTimersByTime(250);
    expect(calls).toEqual(['a', 'b']);
  });

  it('freezes the countdown while paused', () => {
    const run = vi.fn();
    const timeline = new ToastTimeline();
    timeline.start([{ at: 100, run }]);
    vi.advanceTimersByTime(60);
    timeline.pause();
    vi.advanceTimersByTime(1000);
    expect(run).not.toHaveBeenCalled();
    timeline.resume();
    vi.advanceTimersByTime(45);
    expect(run).toHaveBeenCalledTimes(1);
  });
});
