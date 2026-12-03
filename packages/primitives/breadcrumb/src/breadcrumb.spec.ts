import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { OporI18n } from '@opor/primitives/i18n';
import { OporBreadcrumbItemPrimitive, OporBreadcrumbPrimitive } from './breadcrumb';

@Component({
  imports: [OporBreadcrumbPrimitive, OporBreadcrumbItemPrimitive],
  template: `
    <nav oporBreadcrumbPrimitive class="crumbs" [label]="label()">
      <ol>
        <li oporBreadcrumbItemPrimitive><a href="#databases">Databases</a></li>
        <li oporBreadcrumbItemPrimitive #team="oporBreadcrumbItemPrimitive" [isCurrent]="current() === 'team'"><span [attr.aria-current]="team.ariaCurrent()">Team</span></li>
        <li oporBreadcrumbItemPrimitive #db="oporBreadcrumbItemPrimitive" [isCurrent]="current() === 'db'"><span [attr.aria-current]="db.ariaCurrent()">PROD_ACME_01</span></li>
      </ol>
    </nav>
    <div oporBreadcrumbPrimitive class="div" label="Sections"><ol><li oporBreadcrumbItemPrimitive isCurrent #home="oporBreadcrumbItemPrimitive"><span [attr.aria-current]="home.ariaCurrent()">Home</span></li></ol></div>
  `,
})
class Host {
  readonly label = signal<string | null>(null);
  readonly current = signal('db');
}

async function setup() {
  const fixture = TestBed.createComponent(Host);
  await fixture.whenStable();
  const el = fixture.nativeElement as HTMLElement;
  return { fixture, el, host: fixture.componentInstance, nav: el.querySelector('.crumbs') as HTMLElement, items: Array.from(el.querySelectorAll('.crumbs li')) };
}

describe('OporBreadcrumbPrimitive', () => {
  // A failing expectation must not leave console.warn mocked for the next test
  afterEach(() => jest.restoreAllMocks());

  it('is a navigation landmark named "Breadcrumb", in the language of OporI18n, or by its label', async () => {
    const { fixture, host, nav, el } = await setup();
    expect(nav.hasAttribute('role')).toBe(false);
    expect(nav.getAttribute('aria-label')).toBe('Breadcrumb');
    expect(el.querySelector('.div')?.getAttribute('role')).toBe('navigation');
    TestBed.inject(OporI18n).locale.set('es');
    await fixture.whenStable();
    expect(nav.getAttribute('aria-label')).toBe('Ruta de navegación');
    host.label.set('Path');
    await fixture.whenStable();
    expect(nav.getAttribute('aria-label')).toBe('Path');
  });

  it('marks only the current page: data-current on the item, ariaCurrent() for what names it (never the list item)', async () => {
    const { fixture, host, items, nav } = await setup();
    expect(items.map((li) => li.hasAttribute('data-current'))).toEqual([false, false, true]);
    expect(items.map((li) => li.getAttribute('aria-current'))).toEqual([null, null, null]);
    expect(Array.from(nav.querySelectorAll('[aria-current="page"]')).map((e) => e.textContent)).toEqual(['PROD_ACME_01']);
    host.current.set('team');
    await fixture.whenStable();
    expect(Array.from(nav.querySelectorAll('[aria-current="page"]')).map((e) => e.textContent)).toEqual(['Team']);
  });

  it('warns in development when no item, or more than one, is current', async () => {
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => undefined);
    @Component({
      imports: [OporBreadcrumbPrimitive, OporBreadcrumbItemPrimitive],
      template: `<nav oporBreadcrumbPrimitive><ol><li oporBreadcrumbItemPrimitive>A</li></ol></nav>
        <nav oporBreadcrumbPrimitive label="Second"><ol><li oporBreadcrumbItemPrimitive isCurrent>A</li><li oporBreadcrumbItemPrimitive isCurrent>B</li></ol></nav>`,
    })
    class Bad {}
    const fixture = TestBed.createComponent(Bad);
    await fixture.whenStable();
    const messages = warn.mock.calls.map((c) => String(c[0]));
    expect(messages.some((m) => m.includes('mark its last item isCurrent'))).toBe(true);
    expect(messages.some((m) => m.includes('only one item'))).toBe(true);
    warn.mockRestore();
  });

  it('has no axe violations', async () => {
    const { el } = await setup();
    await expect(el).toHaveNoAxeViolations();
  });
});
