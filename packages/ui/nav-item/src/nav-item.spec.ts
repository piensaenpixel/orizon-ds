import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { OporNavItemHarness } from '@opor/ui/nav-item/testing';
import { OporNavItem } from './nav-item';

@Component({
  imports: [OporNavItem],
  template: `
    <nav aria-label="Main">
      <a opor-nav-item href="#home" label="Home" isCurrent [isCollapsed]="collapsed()"><svg slot="icon-start" viewBox="0 0 24 24"><path d="M3 10l9-7 9 7" /></svg></a>
      <a opor-nav-item href="#det" label="Detections" [count]="3" countLabel="3 new" shortcut="D" [isCollapsed]="collapsed()"><svg slot="icon-start" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9" /></svg></a>
      <button opor-nav-item label="Reports" [isExpanded]="open()" [level]="1" (click)="open.set(!open())"><svg slot="icon-start" viewBox="0 0 24 24"><path d="M3 7h18v13H3z" /></svg></button>
      <button opor-nav-item label="Billing" disabled><svg slot="icon-start" viewBox="0 0 24 24"><path d="M3 7h18v13H3z" /></svg></button>
    </nav>
  `,
})
class Host {
  readonly collapsed = signal(false);
  readonly open = signal(false);
}

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function setup() {
  const fixture = TestBed.createComponent(Host);
  document.body.appendChild(fixture.nativeElement);
  await fixture.whenStable();
  const loader = TestbedHarnessEnvironment.loader(fixture);
  return {
    fixture,
    host: fixture.componentInstance,
    loader,
    home: await loader.getHarness(OporNavItemHarness.with({ label: 'Home' })),
    det: await loader.getHarness(OporNavItemHarness.with({ label: 'Detections' })),
    folder: await loader.getHarness(OporNavItemHarness.with({ label: 'Reports' })),
    billing: await loader.getHarness(OporNavItemHarness.with({ label: 'Billing' })),
  };
}

describe('OporNavItem', () => {
  afterEach(async () => {
    (document.activeElement as HTMLElement | null)?.blur();
    await wait(200);
    document.querySelectorAll('.cdk-overlay-container').forEach((n) => n.remove());
  });

  it('shows the label, the count (read with its label) and the shortcut; marks the current page', async () => {
    const { home, det, loader, fixture } = await setup();
    expect(await home.isCurrent()).toBe(true);
    expect(await det.isCurrent()).toBe(false);
    expect(await det.getCount()).toBe('3');
    expect(await det.getShortcut()).toBe('D');
    expect((fixture.nativeElement as HTMLElement).querySelector('[href="#det"] .opor-visually-hidden')?.textContent?.trim()).toBe(', 3 new');
    expect((await loader.getAllHarnesses(OporNavItemHarness.with({ isCurrent: true }))).length).toBe(1);
  });

  it('expanded, it has no tooltip; collapsed, the label shows in a tooltip and names the item with its count', async () => {
    const { home, det, host } = await setup();
    expect(await home.getTooltipText()).toBeNull();
    await home.blur();
    host.collapsed.set(true);
    expect(await det.isCollapsed()).toBe(true);
    expect(await det.getCollapsedName()).toBe('Detections, 3 new');
    expect(await det.getShortcut()).toBeNull();
    expect(await det.getTooltipText()).toBe('Detections');
  });

  it('a folder of a tree: aria-expanded that follows the click, and its level', async () => {
    const { folder, home } = await setup();
    expect(await folder.isExpanded()).toBe(false);
    expect(await folder.getLevel()).toBe(1);
    await folder.click();
    expect(await folder.isExpanded()).toBe(true);
    expect(await home.isExpanded()).toBeNull();
  });

  it('disabled is native on a button', async () => {
    const { billing, fixture } = await setup();
    expect(await billing.isDisabled()).toBe(true);
    expect(((fixture.nativeElement as HTMLElement).querySelector('button[disabled]') as HTMLElement).textContent?.trim()).toBe('Billing');
  });

  it('has no axe violations, expanded and collapsed', async () => {
    const { fixture, host } = await setup();
    const root = fixture.nativeElement as HTMLElement;
    await expect(root).toHaveNoAxeViolations();
    host.collapsed.set(true);
    await fixture.whenStable();
    await expect(root).toHaveNoAxeViolations();
  });
});
