import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { OporI18n } from '@opor/primitives/i18n';
import { OporBreadcrumbHarness } from '@opor/ui/breadcrumb/testing';
import { OporBreadcrumb, OporBreadcrumbItem } from './breadcrumb';

@Component({
  imports: [OporBreadcrumb, OporBreadcrumbItem],
  template: `
    <opor-breadcrumb>
      <opor-breadcrumb-item><button type="button" (click)="picked = 'databases'">Databases</button></opor-breadcrumb-item>
      <opor-breadcrumb-item><a href="#docs">Docs</a></opor-breadcrumb-item>
      <opor-breadcrumb-item><svg slot="icon-start" viewBox="0 0 24 24"><path d="M3 7h18v13H3z" /></svg>Team</opor-breadcrumb-item>
      <opor-breadcrumb-item isCurrent isMono>PROD_ACME_01 <span class="badge">Read-only</span></opor-breadcrumb-item>
    </opor-breadcrumb>
  `,
})
class Host {
  picked = '';
}

async function setup() {
  const fixture = TestBed.createComponent(Host);
  await fixture.whenStable();
  const loader = TestbedHarnessEnvironment.loader(fixture);
  return { fixture, host: fixture.componentInstance, crumbs: await loader.getHarness(OporBreadcrumbHarness) };
}

describe('OporBreadcrumb', () => {
  it('is a landmark named "Breadcrumb" with a list of items, in order', async () => {
    const { crumbs, fixture } = await setup();
    expect(await crumbs.getLabel()).toBe('Breadcrumb');
    const items = await crumbs.getItems();
    expect(await Promise.all(items.map((i) => i.getText()))).toEqual(['Databases', 'Docs', 'Team', 'PROD_ACME_01 Read-only']);
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('opor-breadcrumb')?.getAttribute('role')).toBe('navigation');
    expect(el.querySelector('[role="list"]')?.children.length).toBe(4);
  });

  it('the last item is the current page, with its own content', async () => {
    const { crumbs } = await setup();
    const current = await crumbs.getCurrent();
    expect(await current?.getText()).toBe('PROD_ACME_01 Read-only');
    expect((await crumbs.getItems({ isCurrent: true })).length).toBe(1);
  });

  it('links and buttons work as the app wrote them; text items have neither', async () => {
    const { crumbs, host } = await setup();
    const [databases, docs, team] = await crumbs.getItems();
    await databases.click();
    expect(host.picked).toBe('databases');
    expect(await docs.isLink()).toBe(true);
    expect(await docs.getHref()).toBe('#docs');
    expect(await team.isLink()).toBe(false);
    await expect(team.click()).rejects.toThrow();
  });

  it('names the landmark in the language of OporI18n', async () => {
    const { crumbs } = await setup();
    TestBed.inject(OporI18n).locale.set('es');
    expect(await crumbs.getLabel()).toBe('Ruta de navegación');
  });

  it('hides the separators and the icon from screen readers, and has no axe violations', async () => {
    const { fixture } = await setup();
    const el = fixture.nativeElement as HTMLElement;
    expect(Array.from(el.querySelectorAll('.separator')).every((s) => s.getAttribute('aria-hidden') === 'true')).toBe(true);
    expect(el.querySelector('[slot="icon-start"]')?.closest('[aria-hidden="true"]')).not.toBeNull();
    await expect(el).toHaveNoAxeViolations();
  });
});
