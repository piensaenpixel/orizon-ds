import { TestBed } from '@angular/core/testing';
import { APP_ID } from '@angular/core';
import { oporFocusables, oporNextIndex } from './focus';
import { OporIdGenerator, oporId } from './id';

describe('focus helpers', () => {
  it('oporFocusables lists what Tab reaches, skipping disabled, inert and hidden parts', () => {
    document.body.innerHTML = `
      <div id="box">
        <button id="a">A</button>
        <button disabled>B</button>
        <a href="#" id="c">C</a>
        <div hidden><button>D</button></div>
        <div inert><button>E</button></div>
        <span tabindex="-1">F</span>
        <span tabindex="0" id="g">G</span>
      </div>`;
    expect(oporFocusables(document.getElementById('box')).map((el) => el.id)).toEqual(['a', 'c', 'g']);
  });

  it('oporFocusables follows fieldset[disabled] (except its first legend) and counts summary, iframe and contenteditable', () => {
    document.body.innerHTML = `
      <div id="box">
        <fieldset disabled>
          <legend><button id="in-legend">L</button></legend>
          <input id="off" />
        </fieldset>
        <details><summary id="sum">More</summary><summary id="second">Not a summary</summary></details>
        <iframe id="frame" title="Preview"></iframe>
        <div contenteditable="true" id="edit"></div>
        <input type="hidden" />
      </div>`;
    expect(oporFocusables(document.getElementById('box')).map((el) => el.id)).toEqual(['in-legend', 'sum', 'frame', 'edit']);
  });

  it('oporNextIndex returns null for an empty list', () => {
    expect(oporNextIndex('ArrowDown', 0, 0)).toBeNull();
    expect(oporNextIndex('Home', 0, 0)).toBeNull();
  });

  it('oporId gives unique ids, prefixed with the APP_ID when the app sets one', () => {
    const a = TestBed.runInInjectionContext(() => oporId('field'));
    const b = TestBed.runInInjectionContext(() => oporId('field'));
    expect(a).not.toBe(b);
    expect(a.startsWith('field-')).toBe(true);
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({ providers: [{ provide: APP_ID, useValue: 'shop' }] });
    expect(TestBed.inject(OporIdGenerator).next('field')).toMatch(/^field-shop-/);
  });

  it('oporNextIndex wraps and follows the orientation and direction', () => {
    expect(oporNextIndex('ArrowDown', 2, 3)).toBe(0);
    expect(oporNextIndex('ArrowUp', 0, 3)).toBe(2);
    expect(oporNextIndex('ArrowRight', 0, 3)).toBeNull();
    expect(oporNextIndex('ArrowRight', 0, 3, 'horizontal')).toBe(1);
    expect(oporNextIndex('ArrowRight', 0, 3, 'horizontal', true)).toBe(2);
    expect(oporNextIndex('End', 0, 3)).toBe(2);
    expect(oporNextIndex('Home', 2, 3)).toBe(0);
  });
});
