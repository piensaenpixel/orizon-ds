import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { OporButtonPrimitive } from '@opor/primitives/button';
import { OPOR_NAV_GROUP, OporNavItemPrimitive } from './nav-item';

const collapsed = signal(false);

@Component({
  imports: [OporButtonPrimitive, OporNavItemPrimitive],
  providers: [{ provide: OPOR_NAV_GROUP, useValue: { isCollapsed: collapsed } }],
  template: `
    <nav aria-label="Main">
      <a oporButtonPrimitive oporNavItemPrimitive class="home" href="#home" label="Home" [isCurrent]="current() === 'home'">Home</a>
      <a oporButtonPrimitive oporNavItemPrimitive class="det" href="#det" label="Detections" [count]="count()" countLabel="3 new" [isCurrent]="current() === 'det'">Detections</a>
      <button oporButtonPrimitive oporNavItemPrimitive class="folder" label="Reports" [isExpanded]="open()" [level]="1" (click)="open.set(!open())">Reports</button>
      <button oporButtonPrimitive oporNavItemPrimitive class="pinned" label="Pinned" [isCollapsed]="false">Pinned</button>
    </nav>
  `,
})
class Host {
  readonly current = signal('home');
  readonly count = signal<number | null>(3);
  readonly open = signal(false);
}

async function setup() {
  collapsed.set(false);
  const fixture = TestBed.createComponent(Host);
  await fixture.whenStable();
  const el = fixture.nativeElement as HTMLElement;
  const q = (s: string) => el.querySelector(s) as HTMLElement;
  return { fixture, el, host: fixture.componentInstance, home: q('.home'), det: q('.det'), folder: q('.folder'), pinned: q('.pinned') };
}

describe('OporNavItemPrimitive', () => {
  it('marks the current page with aria-current, and only it', async () => {
    const { fixture, host, home, det } = await setup();
    expect(home.getAttribute('aria-current')).toBe('page');
    expect(det.hasAttribute('aria-current')).toBe(false);
    host.current.set('det');
    await fixture.whenStable();
    expect(home.hasAttribute('aria-current')).toBe(false);
    expect(det.getAttribute('aria-current')).toBe('page');
  });

  it('a folder says whether it is open; an item that is not a folder has no aria-expanded', async () => {
    const { fixture, folder, home } = await setup();
    expect(folder.getAttribute('aria-expanded')).toBe('false');
    expect(folder.getAttribute('type')).toBe('button');
    folder.click();
    await fixture.whenStable();
    expect(folder.getAttribute('aria-expanded')).toBe('true');
    expect(home.hasAttribute('aria-expanded')).toBe(false);
  });

  it('collapsed with its group: named by the label and the count; its own setting wins', async () => {
    const { fixture, host, home, det, pinned } = await setup();
    expect(home.hasAttribute('aria-label')).toBe(false);
    collapsed.set(true);
    await fixture.whenStable();
    expect(home.getAttribute('aria-label')).toBe('Home');
    expect(det.getAttribute('aria-label')).toBe('Detections, 3 new');
    expect(det.hasAttribute('data-collapsed')).toBe(true);
    expect(pinned.hasAttribute('aria-label')).toBe(false);
    host.count.set(0);
    await fixture.whenStable();
    expect(det.getAttribute('aria-label')).toBe('Detections');
  });

  it('has no axe violations, expanded and collapsed', async () => {
    const { fixture, el } = await setup();
    await expect(el).toHaveNoAxeViolations();
    collapsed.set(true);
    await fixture.whenStable();
    await expect(el).toHaveNoAxeViolations();
  });
});
