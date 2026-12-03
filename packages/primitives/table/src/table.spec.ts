import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { OporI18n } from '@opor/primitives/i18n';
import { OporTableScrollPrimitive } from './table';

@Component({
  imports: [OporTableScrollPrimitive],
  template: `
    <h2 id="sql-title">Top SQL</h2>
    <div class="box" oporTableScrollPrimitive #s="oporTableScrollPrimitive" [label]="label()" [labelledBy]="labelledBy()" style="width: 100px; overflow-x: auto">
      <table style="width: 400px"><caption>Top SQL</caption><tr><th scope="col">SQL_ID</th></tr><tr><td><button type="button">Open</button></td></tr></table>
    </div>
    <p class="empty">{{ s.emptyText() }}</p>
  `,
})
class Host {
  readonly label = signal<string | undefined>(undefined);
  readonly labelledBy = signal<string | undefined>(undefined);
}

/** jsdom has no layout: make the box report that it scrolls. */
function scrolls(el: HTMLElement) {
  Object.defineProperty(el, 'scrollWidth', { configurable: true, value: 400 });
  Object.defineProperty(el, 'clientWidth', { configurable: true, value: 100 });
}

async function setup(scrolling = true) {
  const fixture = TestBed.createComponent(Host);
  const el = fixture.nativeElement as HTMLElement;
  const box = el.querySelector('.box') as HTMLElement;
  if (scrolling) scrolls(box);
  await fixture.whenStable();
  return { fixture, host: fixture.componentInstance, el, box };
}

describe('OporTableScrollPrimitive', () => {
  it('a box that scrolls is a named region with a Tab stop, even with controls inside', async () => {
    const { fixture, host, box } = await setup();
    expect(box.getAttribute('tabindex')).toBe('0');
    expect(box.getAttribute('role')).toBe('region');
    expect(box.getAttribute('aria-label')).toBe('Table');
    host.label.set('Top SQL by elapsed time');
    await fixture.whenStable();
    expect(box.getAttribute('aria-label')).toBe('Top SQL by elapsed time');
    host.labelledBy.set('sql-title');
    await fixture.whenStable();
    expect(box.getAttribute('aria-labelledby')).toBe('sql-title');
    expect(box.hasAttribute('aria-label')).toBe(false);
  });

  it('a box that does not scroll is plain', async () => {
    const { box } = await setup(false);
    expect(box.hasAttribute('tabindex')).toBe(false);
    expect(box.hasAttribute('role')).toBe(false);
  });

  it('the default name and the empty text speak Spanish, with lang', async () => {
    const { fixture, el, box } = await setup();
    expect(el.querySelector('.empty')?.textContent).toBe('Nothing to show');
    TestBed.inject(OporI18n).locale.set('es');
    await fixture.whenStable();
    expect(box.getAttribute('aria-label')).toBe('Tabla');
    expect(box.getAttribute('lang')).toBe('es');
    expect(el.querySelector('.empty')?.textContent).toBe('Nada que mostrar');
  });

  it('has no axe violations', async () => {
    const { el } = await setup();
    await expect(el).toHaveNoAxeViolations();
  });
});
