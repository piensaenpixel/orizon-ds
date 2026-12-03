import { TestBed } from '@angular/core/testing';
import { OPOR_TOAST_MS, OPOR_TOAST_RESUME_MS, OporToastStack } from './toast';

describe('OporToastStack', () => {
  let stack: OporToastStack;
  beforeEach(() => {
    jest.useFakeTimers();
    stack = TestBed.inject(OporToastStack);
  });
  afterEach(() => jest.useRealTimers());

  it('shows one toast, success by default, and a plain one times out', () => {
    stack.show('Link copied');
    expect(stack.current()).toMatchObject({ message: 'Link copied', tone: 'green', action: null, isPersistent: false });
    jest.advanceTimersByTime(OPOR_TOAST_MS);
    expect(stack.current()).toBeNull();
  });

  it('a toast with an action, or a red one, never times out (WCAG 2.2.1)', () => {
    stack.show('Deleted', { action: { label: 'Undo', run: () => undefined }, duration: 10 });
    jest.advanceTimersByTime(60_000);
    expect(stack.current()?.isPersistent).toBe(true);
    stack.dismiss();
    stack.show('Failed', { tone: 'red' });
    jest.advanceTimersByTime(60_000);
    expect(stack.current()?.message).toBe('Failed');
  });

  it('a plain toast waits behind one with an action and shows when it closes', () => {
    stack.show('Deleted', { action: { label: 'Undo', run: () => undefined } });
    stack.show('Saved');
    expect(stack.current()?.message).toBe('Deleted');
    stack.dismiss();
    expect(stack.current()?.message).toBe('Saved');
  });

  it('act() closes the toast and runs its action', () => {
    const run = jest.fn();
    stack.show('Deleted', { action: { label: 'Undo', run } });
    stack.act();
    expect(run).toHaveBeenCalledTimes(1);
    expect(stack.current()).toBeNull();
  });

  it('waits while hovered or focused, and gets at least OPOR_TOAST_RESUME_MS back', () => {
    stack.show('Saved');
    jest.advanceTimersByTime(OPOR_TOAST_MS - 100);
    stack.pause('hover');
    stack.pause('focus');
    jest.advanceTimersByTime(10_000);
    stack.resume('hover');
    jest.advanceTimersByTime(10_000);
    expect(stack.current()).not.toBeNull();
    stack.resume('focus');
    jest.advanceTimersByTime(OPOR_TOAST_RESUME_MS - 1);
    expect(stack.current()).not.toBeNull();
    jest.advanceTimersByTime(1);
    expect(stack.current()).toBeNull();
  });

  it('the first Toaster registered owns the stack; the next takes over when it goes', () => {
    const a = {};
    const b = {};
    stack.register(a);
    stack.register(b);
    expect(stack.owner()).toBe(a);
    stack.unregister(a);
    expect(stack.owner()).toBe(b);
  });
});
