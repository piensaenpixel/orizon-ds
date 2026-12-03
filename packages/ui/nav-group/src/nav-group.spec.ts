import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { OporNavGroupHarness } from '@opor/ui/nav-group/testing';
import { OporNavItem } from '@opor/ui/nav-item';
import { OporNavGroup } from './nav-group';

@Component({
  imports: [OporNavGroup, OporNavItem],
  template: `
    <nav aria-label="Main" style="width: 240px">
      <opor-nav-group [isCollapsed]="collapsed()">
        <a opor-nav-item href="#overview" label="Overview" isCurrent><svg slot="icon-start" viewBox="0 0 24 24"><path d="M3 3h18v18H3z" /></svg></a>
      </opor-nav-group>
      <opor-nav-group label="Management" [count]="2" countLabel="2 open actions" isCollapsible [(isOpen)]="open" [isCollapsed]="collapsed()">
        <a opor-nav-item href="#actions" label="Actions" [count]="2"><svg slot="icon-start" viewBox="0 0 24 24"><path d="M3 3h18v18H3z" /></svg></a>
        <a opor-nav-item href="#reports" label="Reports"><svg slot="icon-start" viewBox="0 0 24 24"><path d="M3 3h18v18H3z" /></svg></a>
      </opor-nav-group>
    </nav>
  `,
})
class Host {
  readonly collapsed = signal(false);
  open = true;
}

async function setup() {
  const fixture = TestBed.createComponent(Host);
  document.body.appendChild(fixture.nativeElement);
  await fixture.whenStable();
  const loader = TestbedHarnessEnvironment.loader(fixture);
  return {
    fixture,
    host: fixture.componentInstance,
    root: fixture.nativeElement as HTMLElement,
    loader,
    manage: await loader.getHarness(OporNavGroupHarness.with({ label: 'Management' })),
  };
}

describe('OporNavGroup', () => {
  afterEach(() => (document.body.innerHTML = ''));

  it('a heading with its count names the group; a group without one only groups', async () => {
    const { manage, loader, root } = await setup();
    expect(await manage.getCount()).toBe('2');
    expect((await manage.getItems()).length).toBe(2);
    const [first] = await loader.getAllHarnesses(OporNavGroupHarness);
    expect(await first.getLabel()).toBeNull();
    const group = root.querySelectorAll('opor-nav-group')[1];
    expect(document.getElementById(group.getAttribute('aria-labelledby') ?? '')?.textContent).toBe('Management');
    expect(group.querySelector('.toggle .opor-visually-hidden')?.textContent).toBe(', 2 open actions');
  });

  it('a collapsible group folds its rows, which become inert', async () => {
    const { manage, host, root } = await setup();
    expect(await manage.isFoldable()).toBe(true);
    expect(await manage.isOpen()).toBe(true);
    await manage.toggle();
    expect(await manage.isOpen()).toBe(false);
    expect(host.open).toBe(false);
    const toggle = root.querySelector('.toggle') as HTMLElement;
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    expect(document.getElementById(toggle.getAttribute('aria-controls') ?? '')?.hasAttribute('inert')).toBe(true);
  });

  it('collapsed: the heading hides behind a line, the items show only icons, nothing folds', async () => {
    const { manage, host, fixture, root } = await setup();
    host.collapsed.set(true);
    await fixture.whenStable();
    expect(await manage.isCollapsed()).toBe(true);
    expect(await manage.isFoldable()).toBe(false);
    expect(await manage.isOpen()).toBe(true);
    expect(await manage.getLabel()).toBe('Management');
    const [actions] = await manage.getItems();
    expect(await actions.isCollapsed()).toBe(true);
    expect(await actions.getCollapsedName()).toBe('Actions, 2');
    expect(root.querySelector('.separator')).not.toBeNull();
  });

  it('has no axe violations, open, folded and collapsed', async () => {
    const { manage, host, fixture, root } = await setup();
    await expect(root).toHaveNoAxeViolations();
    await manage.toggle();
    await expect(root).toHaveNoAxeViolations();
    host.collapsed.set(true);
    await fixture.whenStable();
    await expect(root).toHaveNoAxeViolations();
  });
});
