import { TestBed } from '@angular/core/testing';
import { ToastService } from './toast.service';
import { ToastStore } from './toast.store';

describe('ToastService', () => {
  let toast: ToastService;
  let store: ToastStore;

  beforeEach(() => {
    toast = TestBed.inject(ToastService);
    store = TestBed.inject(ToastStore);
  });

  it('returns an id and stores the toast with its state', () => {
    const id = toast.error({ title: 'Boom' });
    expect(store.find(id)?.content().state).toBe('error');
  });

  it('requires a button for action toasts', () => {
    expect(() => toast.action({ title: 'Upload' })).toThrow();
  });

  it('updates a toast in place when given its id', () => {
    const id = toast.error({ title: 'Boom' });
    toast.success({ id, title: 'Fixed' });
    expect(store.toasts().length).toBe(1);
    expect(store.find(id)?.content()).toMatchObject({
      state: 'success',
      options: { title: 'Fixed' },
    });
  });

  it('dismisses one toast and clears by position', () => {
    const left = toast.info({ title: 'L', position: 'top-left' });
    toast.info({ title: 'R', position: 'top-right' });
    toast.clear('top-left');
    expect(store.find(left)?.leaving()).toBe(true);
    expect(store.toasts().filter((record) => record.leaving()).length).toBe(1);
  });

  describe('promise', () => {
    it('morphs one toast from loading to success and returns the original promise', async () => {
      const work = Promise.resolve(42);
      const result = toast.promise(work, {
        loading: { title: 'Working' },
        success: (value) => ({ title: `Done ${value}` }),
        error: { title: 'Failed' },
      });
      expect(result).toBe(work);
      const [record] = store.toasts();
      expect(record.content().state).toBe('loading');
      await work;
      expect(store.toasts().length).toBe(1);
      expect(record.content()).toMatchObject({ state: 'success', options: { title: 'Done 42' } });
    });

    it('ends in error on the same toast and does not swallow the rejection', async () => {
      const work = Promise.reject(new Error('declined'));
      const result = toast.promise(work, {
        loading: { title: 'Paying' },
        success: { title: 'Paid' },
        error: { title: 'Payment Failed' },
      });
      await expect(result).rejects.toThrow('declined');
      expect(store.toasts().length).toBe(1);
      expect(store.toasts()[0].content().options.title).toBe('Payment Failed');
    });

    it('uses the action state when an action is supplied', async () => {
      const work = Promise.resolve();
      toast.promise(work, {
        loading: { title: 'Uploading' },
        success: { title: 'Uploaded' },
        action: { title: 'Uploaded', button: { title: 'Share', onClick: () => undefined } },
        error: { title: 'Failed' },
      });
      await work;
      expect(store.toasts()[0].content().state).toBe('action');
    });
  });
});
