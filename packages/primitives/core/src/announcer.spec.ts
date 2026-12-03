import { TestBed } from '@angular/core/testing';
import { OPOR_ANNOUNCE_DELAY_MS, OPOR_ANNOUNCE_HOLD_MS, OporAnnouncer } from './announcer';

describe('OporAnnouncer', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => {
    TestBed.inject(OporAnnouncer).ngOnDestroy();
    jest.useRealTimers();
  });

  const step = OPOR_ANNOUNCE_DELAY_MS + OPOR_ANNOUNCE_HOLD_MS;

  it('writes a message after a tick in one polite region', () => {
    const announcer = TestBed.inject(OporAnnouncer);
    announcer.announce('Saved');
    expect(announcer.text).toBe('');
    jest.advanceTimersByTime(OPOR_ANNOUNCE_DELAY_MS);
    expect(announcer.text).toBe('Saved');
    expect(document.querySelectorAll('[aria-live="polite"]').length).toBe(1);
  });

  it('queues messages instead of replacing them: each one is written in turn', () => {
    const announcer = TestBed.inject(OporAnnouncer);
    const said: string[] = [];
    announcer.announce('Name is required');
    announcer.announce('Done');
    for (let t = 0; t < step * 3; t += 10) {
      jest.advanceTimersByTime(10);
      if (announcer.text && said[said.length - 1] !== announcer.text) said.push(announcer.text);
    }
    expect(said).toEqual(['Name is required', 'Done']);
  });

  it('drops a message already waiting, but says again one that was already said', () => {
    const announcer = TestBed.inject(OporAnnouncer);
    const said: string[] = [];
    const watch = (ms: number) => {
      for (let t = 0; t < ms; t += 10) {
        jest.advanceTimersByTime(10);
        if (announcer.text && said[said.length - 1] !== announcer.text) said.push(announcer.text);
      }
    };
    announcer.announce('A');
    announcer.announce('B');
    announcer.announce('B');
    watch(step * 3);
    expect(said).toEqual(['A', 'B']);
    announcer.announce('B');
    expect(announcer.text).toBe('');
    jest.advanceTimersByTime(OPOR_ANNOUNCE_DELAY_MS);
    expect(announcer.text).toBe('B');
  });

  it('sets lang per message', () => {
    const announcer = TestBed.inject(OporAnnouncer);
    announcer.announce('Listo', 'es');
    announcer.announce('Done');
    jest.advanceTimersByTime(OPOR_ANNOUNCE_DELAY_MS);
    expect(document.getElementById('opor-announcer')?.getAttribute('lang')).toBe('es');
    jest.advanceTimersByTime(step);
    expect(announcer.text).toBe('Done');
    expect(document.getElementById('opor-announcer')?.hasAttribute('lang')).toBe(false);
  });
});
