import { scheduleFor } from './toast-timing';

describe('scheduleFor', () => {
  it('uses the product defaults for a 6000 ms toast', () => {
    const schedule = scheduleFor({ state: 'success', duration: 6000, hasBody: true });
    expect(schedule).toEqual({ expandAt: 150, collapseAt: 4000, leaveAt: 5400 });
  });

  it('never expands a toast with nothing to show', () => {
    const schedule = scheduleFor({ state: 'success', hasBody: false });
    expect(schedule.expandAt).toBeNull();
    expect(schedule.collapseAt).toBeNull();
  });

  it('keeps a sticky toast open: no collapse and no leave', () => {
    const schedule = scheduleFor({ state: 'info', duration: null, hasBody: true });
    expect(schedule).toEqual({ expandAt: 150, collapseAt: null, leaveAt: null });
  });

  it('waits for the user when autopilot is off', () => {
    const schedule = scheduleFor({ state: 'info', autopilot: false, hasBody: true });
    expect(schedule.expandAt).toBeNull();
    expect(schedule.leaveAt).toBe(5400);
  });

  it('honours custom autopilot delays', () => {
    const schedule = scheduleFor({
      state: 'info',
      autopilot: { expand: 300, collapse: 900 },
      hasBody: true,
    });
    expect([schedule.expandAt, schedule.collapseAt]).toEqual([300, 900]);
  });

  it('keeps loading toasts until a promise replaces them', () => {
    expect(scheduleFor({ state: 'loading', hasBody: false }).leaveAt).toBeNull();
  });
});
