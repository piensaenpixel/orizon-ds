import { OporTypeahead, oporIsTypeaheadKey } from './typeahead';

const labels = ['Apple', 'Banana', 'Blueberry', 'Cherry', 'blackberry'];

describe('OporTypeahead', () => {
  it('a letter moves to the next item that starts with it, cycling; a prefix narrows it', () => {
    const t = new OporTypeahead();
    expect(t.next('b', labels, -1)).toBe(1);
    expect(t.next('b', labels, 1)).toBe(2);
    expect(t.next('b', labels, 2)).toBe(4);
    t.reset();
    expect(t.next('b', labels, 0)).toBe(1);
    expect(t.next('l', labels, 1)).toBe(2);
    expect(t.next('a', labels, 2)).toBe(4);
  });

  it('skips items that are not enabled, and says when nothing matches', () => {
    const t = new OporTypeahead();
    expect(t.next('b', labels, -1, (i) => i !== 1)).toBe(2);
    t.reset();
    expect(t.next('z', labels, 0)).toBe(-1);
  });

  it('a pause starts a new prefix; isTyping only while one is being typed', () => {
    jest.useFakeTimers();
    const t = new OporTypeahead();
    t.next('c', labels, -1);
    expect(t.isTyping()).toBe(true);
    jest.advanceTimersByTime(600);
    expect(t.isTyping()).toBe(false);
    expect(t.next('a', labels, 3)).toBe(0);
    jest.useRealTimers();
  });

  it('only plain characters type', () => {
    expect(oporIsTypeaheadKey(new KeyboardEvent('keydown', { key: 'a' }))).toBe(true);
    expect(oporIsTypeaheadKey(new KeyboardEvent('keydown', { key: 'a', ctrlKey: true }))).toBe(false);
    expect(oporIsTypeaheadKey(new KeyboardEvent('keydown', { key: 'ArrowDown' }))).toBe(false);
  });
});
