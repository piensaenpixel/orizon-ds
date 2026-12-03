import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { OporListRowPrimitive, OporListRowsPrimitive, OporTemplateCardPrimitive, type OporListRowCurrent } from './list-row';

@Component({
  imports: [OporListRowsPrimitive, OporListRowPrimitive, OporTemplateCardPrimitive],
  template: `
    <div oporListRowsPrimitive label="Metrics">
      <div class="pick" oporListRowPrimitive #pick="oporListRowPrimitive" [selected]="selected()">
        <button type="button" [attr.aria-pressed]="pick.ariaPressed()" [attr.aria-current]="pick.ariaCurrent()">Response time</button>
      </div>
      <div class="link" oporListRowPrimitive #link="oporListRowPrimitive" href="#/findings" [current]="current()">
        <a href="#/findings" [attr.aria-current]="link.ariaCurrent()">Findings</a>
      </div>
      <div class="static" oporListRowPrimitive #still="oporListRowPrimitive" isStatic><span>Load finished</span></div>
    </div>
    <div class="alone" oporListRowPrimitive #alone="oporListRowPrimitive"><button type="button">Alone</button></div>
    <button oporTemplateCardPrimitive #card="oporTemplateCardPrimitive" description="Last load per source" [selected]="cardSelected()">
      Load health <span [id]="card.descriptionId" aria-hidden="true">Last load per source</span>
    </button>
  `,
})
class Host {
  readonly selected = signal<boolean | undefined>(false);
  readonly current = signal<OporListRowCurrent | undefined>(true);
  readonly cardSelected = signal<boolean | undefined>(undefined);
}

async function setup() {
  const fixture = TestBed.createComponent(Host);
  await fixture.whenStable();
  const el = fixture.nativeElement as HTMLElement;
  const row = (cls: string) => fixture.debugElement.query((d) => d.nativeElement.classList?.contains(cls)).injector.get(OporListRowPrimitive);
  return { fixture, host: fixture.componentInstance, el, row };
}

describe('OporListRowsPrimitive and OporListRowPrimitive', () => {
  it('a list named by its label; its rows are list items, a row outside a list is not', async () => {
    const { el } = await setup();
    const list = el.querySelector('[oporListRowsPrimitive]') as HTMLElement;
    expect(list.getAttribute('role')).toBe('list');
    expect(list.getAttribute('aria-label')).toBe('Metrics');
    expect(el.querySelector('.pick')?.getAttribute('role')).toBe('listitem');
    expect(el.querySelector('.alone')?.hasAttribute('role')).toBe(false);
  });

  it('kind: button by default, link with href, static with isStatic', async () => {
    const { row } = await setup();
    expect(row('pick').kind()).toBe('button');
    expect(row('link').kind()).toBe('link');
    expect(row('static').kind()).toBe('static');
  });

  it('selected makes a button row a toggle (aria-pressed); left out, it is a plain button', async () => {
    const { fixture, host, el, row } = await setup();
    const btn = el.querySelector('.pick button') as HTMLButtonElement;
    expect(btn.getAttribute('aria-pressed')).toBe('false');
    expect(row('pick').isOn()).toBe(false);
    host.selected.set(true);
    await fixture.whenStable();
    expect(btn.getAttribute('aria-pressed')).toBe('true');
    expect(row('pick').isOn()).toBe(true);
    host.selected.set(undefined);
    await fixture.whenStable();
    expect(btn.hasAttribute('aria-pressed')).toBe(false);
    expect(row('pick').isSelectable()).toBe(false);
  });

  it('current: page on a link given true, else its value; a static row has none', async () => {
    const { fixture, host, el, row } = await setup();
    const a = el.querySelector('.link a') as HTMLAnchorElement;
    expect(a.getAttribute('aria-current')).toBe('page');
    host.current.set('step');
    await fixture.whenStable();
    expect(a.getAttribute('aria-current')).toBe('step');
    host.current.set(false);
    await fixture.whenStable();
    expect(a.hasAttribute('aria-current')).toBe(false);
    expect(row('static').ariaCurrent()).toBeNull();
  });

  it('warns in development when a link is given selected', async () => {
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => undefined);
    @Component({
      imports: [OporListRowPrimitive],
      template: `<div oporListRowPrimitive href="#/a" [selected]="true"></div><div oporListRowPrimitive isStatic current="page"></div>`,
    })
    class Wrong {}
    const fixture = TestBed.createComponent(Wrong);
    await fixture.whenStable();
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('mark it with current, not selected'), expect.anything());
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('static ListRow takes no href'), expect.anything());
    warn.mockRestore();
  });

  it('has no axe violations', async () => {
    const { el } = await setup();
    await expect(el).toHaveNoAxeViolations();
  });
});

describe('OporTemplateCardPrimitive', () => {
  it('a button described by its description; selected makes it a toggle', async () => {
    const { fixture, host, el } = await setup();
    const card = el.querySelector('button[oporTemplateCardPrimitive]') as HTMLButtonElement;
    expect(card.getAttribute('type')).toBe('button');
    expect(card.hasAttribute('aria-pressed')).toBe(false);
    expect(el.querySelector(`#${card.getAttribute('aria-describedby')}`)?.textContent).toBe('Last load per source');
    host.cardSelected.set(true);
    await fixture.whenStable();
    expect(card.getAttribute('aria-pressed')).toBe('true');
  });
});
