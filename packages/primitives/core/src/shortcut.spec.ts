import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { OPOR_FOCUS_ACTION_SHORTCUT, oporIsShortcut, oporShortcut } from './shortcut';

const press = (init: KeyboardEventInit) => {
  const event = new KeyboardEvent('keydown', { bubbles: true, cancelable: true, ...init });
  document.body.dispatchEvent(event);
  return event;
};

describe('oporShortcut', () => {
  it('matches the physical key and exactly those modifiers', () => {
    const base = { code: 'KeyT', altKey: true, shiftKey: true };
    expect(oporIsShortcut(new KeyboardEvent('keydown', base), OPOR_FOCUS_ACTION_SHORTCUT)).toBe(true);
    expect(oporIsShortcut(new KeyboardEvent('keydown', { ...base, ctrlKey: true }), OPOR_FOCUS_ACTION_SHORTCUT)).toBe(false);
    expect(oporIsShortcut(new KeyboardEvent('keydown', { code: 'KeyT', altKey: true }), OPOR_FOCUS_ACTION_SHORTCUT)).toBe(false);
  });

  it('listens on the document while its owner lives, and prevents the default only when handled', () => {
    let handled = true;
    const run = jest.fn(() => handled);
    @Component({ template: '' })
    class Owner {
      constructor() {
        oporShortcut(OPOR_FOCUS_ACTION_SHORTCUT, run);
      }
    }
    const fixture = TestBed.createComponent(Owner);
    expect(press({ code: 'KeyT', altKey: true, shiftKey: true }).defaultPrevented).toBe(true);
    handled = false;
    expect(press({ code: 'KeyT', altKey: true, shiftKey: true }).defaultPrevented).toBe(false);
    press({ code: 'KeyT' });
    expect(run).toHaveBeenCalledTimes(2);
    fixture.destroy();
    press({ code: 'KeyT', altKey: true, shiftKey: true });
    expect(run).toHaveBeenCalledTimes(2);
  });
});
