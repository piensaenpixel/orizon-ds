import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { OporI18n } from '@opor/primitives/i18n';
import { OporNavGroup } from '@opor/ui/nav-group';
import { OporNavItem } from '@opor/ui/nav-item';
import { OporSidebarHarness } from '@opor/ui/sidebar/testing';
import { OporSidebar } from './sidebar';

@Component({
  imports: [OporSidebar, OporNavGroup, OporNavItem],
  template: `
    <opor-sidebar hasToggle [workspaces]="workspaces" [(workspace)]="workspace" [(isCollapsed)]="collapsed">
      <a slot="logo" href="#home" class="logo-link">Orizon</a>
      <opor-nav-group>
        <a opor-nav-item href="#overview" label="Overview" isCurrent><svg slot="icon-start" viewBox="0 0 24 24"><path d="M3 3h18v18H3z" /></svg></a>
        <a opor-nav-item href="#databases" label="Databases" [count]="4" countLabel="4 databases"><svg slot="icon-start" viewBox="0 0 24 24"><path d="M3 3h18v18H3z" /></svg></a>
      </opor-nav-group>
      <opor-nav-group label="Management" isCollapsible>
        <a opor-nav-item href="#actions" label="Actions" [count]="2"><svg slot="icon-start" viewBox="0 0 24 24"><path d="M3 3h18v18H3z" /></svg></a>
      </opor-nav-group>
      <opor-nav-group slot="footer">
        <a opor-nav-item href="#settings" label="Settings"><svg slot="icon-start" viewBox="0 0 24 24"><path d="M3 3h18v18H3z" /></svg></a>
      </opor-nav-group>
    </opor-sidebar>
  `,
})
class Host {
  readonly workspaces = [
    { value: 'acme', label: 'Acme · Production' },
    { value: 'lab', label: 'Acme · Lab' },
  ];
  workspace: string | null | undefined = 'acme';
  collapsed = false;
}

async function setup() {
  const fixture = TestBed.createComponent(Host);
  document.body.appendChild(fixture.nativeElement);
  await fixture.whenStable();
  const loader = TestbedHarnessEnvironment.loader(fixture);
  return { fixture, host: fixture.componentInstance, root: fixture.nativeElement as HTMLElement, sidebar: await loader.getHarness(OporSidebarHarness) };
}

describe('OporSidebar', () => {
  afterEach(() => {
    document.body.innerHTML = '';
    document.querySelectorAll('.cdk-overlay-container').forEach((n) => n.remove());
  });

  it('is the Main navigation landmark with the logo, groups, items with counts and a footer', async () => {
    const { sidebar, root } = await setup();
    const host = root.querySelector('opor-sidebar') as HTMLElement;
    expect(host.getAttribute('role')).toBe('navigation');
    expect(await sidebar.getLabel()).toBe('Main');
    expect(root.querySelector('.top .logo-link')).not.toBeNull();
    expect(root.querySelector('.footer [href="#settings"]')).not.toBeNull();
    expect((await sidebar.getGroups()).length).toBe(3);
    expect((await sidebar.getItems()).length).toBe(4);
    expect(await (await sidebar.getCurrent())?.getLabel()).toBe('Overview');
    const [, databases] = await sidebar.getItems();
    expect(await databases.getCount()).toBe('4');
  });

  it('the workspace selector, under its label, is two-way', async () => {
    const { sidebar, host } = await setup();
    expect(await sidebar.getWorkspaceLabel()).toBe('Workspace');
    expect(await sidebar.getWorkspace()).toBe('Acme · Production');
    await sidebar.selectWorkspace('Acme · Lab');
    expect(host.workspace).toBe('lab');
    expect(await sidebar.getWorkspace()).toBe('Acme · Lab');
  });

  it('the toggle collapses every group and item (aria-pressed), and hides the selector', async () => {
    const { sidebar, host, root } = await setup();
    const toggle = root.querySelector('.toggle') as HTMLElement;
    expect(toggle.getAttribute('aria-label')).toBe('Collapse menu');
    expect(toggle.getAttribute('aria-pressed')).toBe('false');
    await sidebar.toggle();
    expect(host.collapsed).toBe(true);
    expect(await sidebar.isCollapsed()).toBe(true);
    expect(toggle.getAttribute('aria-pressed')).toBe('true');
    expect(await sidebar.getWorkspace()).toBeNull();
    for (const item of await sidebar.getItems()) expect(await item.isCollapsed()).toBe(true);
    const [, databases] = await sidebar.getItems();
    expect(await databases.getCollapsedName()).toBe('Databases, 4 databases');
    const [, manage] = await sidebar.getGroups();
    expect(await manage.isFoldable()).toBe(false);
  });

  it('speaks Spanish with OporI18n', async () => {
    const { sidebar, fixture } = await setup();
    TestBed.inject(OporI18n).locale.set('es');
    await fixture.whenStable();
    expect(await sidebar.getLabel()).toBe('Principal');
    expect(await sidebar.getWorkspaceLabel()).toBe('Espacio de trabajo');
    // The page is not in Spanish: the library's strings carry lang
    const root = fixture.nativeElement as HTMLElement;
    const host = root.querySelector('opor-sidebar') as HTMLElement;
    expect(host.hasAttribute('aria-label')).toBe(false);
    expect(document.getElementById(host.getAttribute('aria-labelledby') ?? '')?.getAttribute('lang')).toBe('es');
    expect(root.querySelector('.toggle')?.getAttribute('lang')).toBe('es');
    expect(root.querySelector('.workspace .label')?.getAttribute('lang')).toBe('es');
    TestBed.inject(OporI18n).locale.set('en');
  });

  it('has no axe violations, expanded and collapsed', async () => {
    const { sidebar, root } = await setup();
    await expect(root).toHaveNoAxeViolations();
    await sidebar.toggle();
    await expect(root).toHaveNoAxeViolations();
  });
});
