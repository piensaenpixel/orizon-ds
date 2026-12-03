import { oporRovingFocus } from './roving-focus';
import { OporTypeahead } from './typeahead';

function list(texts: string[]) {
  const box = document.createElement('div');
  box.innerHTML = texts.map((t) => `<button type="button">${t}</button>`).join('');
  document.body.appendChild(box);
  return [...box.querySelectorAll('button')];
}
const press = (on: HTMLElement, key: string) => {
  const e = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true });
  on.dispatchEvent(e);
  return e;
};
function keyOn(items: HTMLElement[], from: number, key: string, options = {}) {
  items[from].focus();
  const e = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true });
  Object.defineProperty(e, 'target', { value: items[from] });
  return { moved: oporRovingFocus(e, items, options), e };
}

describe('oporRovingFocus', () => {
  afterEach(() => (document.body.innerHTML = ''));

  it('the arrows move focus and wrap; Home and End go to the ends', () => {
    const items = list(['Open', 'Rename', 'Delete']);
    expect(keyOn(items, 0, 'ArrowDown').moved).toBe(true);
    expect(document.activeElement).toBe(items[1]);
    keyOn(items, 0, 'ArrowUp');
    expect(document.activeElement).toBe(items[2]);
    keyOn(items, 2, 'Home');
    expect(document.activeElement).toBe(items[0]);
    keyOn(items, 0, 'End');
    expect(document.activeElement).toBe(items[2]);
  });

  it('horizontal follows the reading direction, and other keys are left alone', () => {
    const items = list(['One', 'Two', 'Three']);
    keyOn(items, 0, 'ArrowRight', { orientation: 'horizontal' });
    expect(document.activeElement).toBe(items[1]);
    keyOn(items, 1, 'ArrowRight', { orientation: 'horizontal', rtl: true });
    expect(document.activeElement).toBe(items[0]);
    const { moved, e } = keyOn(items, 0, 'Enter');
    expect(moved).toBe(false);
    expect(e.defaultPrevented).toBe(false);
    expect(press(items[0], 'x').defaultPrevented).toBe(false);
  });

  it('a grid moves by cell and by row without wrapping', () => {
    const items = list(['a', 'b', 'c', 'd', 'e', 'f']);
    keyOn(items, 0, 'ArrowDown', { columns: 3 });
    expect(document.activeElement).toBe(items[3]);
    keyOn(items, 3, 'ArrowDown', { columns: 3 });
    expect(document.activeElement).toBe(items[5]);
  });

  it('letters move with the typeahead', () => {
    const items = list(['Open', 'Rename', 'Remove']);
    const typeahead = new OporTypeahead();
    keyOn(items, 0, 'r', { typeahead });
    expect(document.activeElement).toBe(items[1]);
    keyOn(items, 1, 'r', { typeahead });
    expect(document.activeElement).toBe(items[2]);
  });

  it('a Space while typing is consumed even with no match; otherwise it is left alone', () => {
    const items = list(['Open', 'Rename', 'Remove']);
    const typeahead = new OporTypeahead();
    keyOn(items, 0, 'o', { typeahead });
    const typing = keyOn(items, 0, ' ', { typeahead });
    expect(typing.e.defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(items[0]);
    const idle = keyOn(items, 0, ' ', { typeahead: new OporTypeahead() });
    expect(idle.e.defaultPrevented).toBe(false);
  });
});
