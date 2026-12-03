import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { OporButtonPrimitive } from '@opor/primitives/button';
import { OPOR_NAV_GROUP, OporNavItemPrimitive } from '@opor/primitives/nav-item';
import { OporNavGroupPrimitive } from './nav-group';

const outer = signal(false);

@Component({
  imports: [OporNavGroupPrimitive, OporNavItemPrimitive, OporButtonPrimitive],
  providers: [{ provide: OPOR_NAV_GROUP, useValue: { isCollapsed: outer } }],
  template: `
    <nav aria-label="Main">
      <div oporNavGroupPrimitive class="main">
        <a oporButtonPrimitive oporNavItemPrimitive class="home" href="#home" label="Home">Home</a>
      </div>
      <div oporNavGroupPrimitive #g="oporNavGroupPrimitive" class="manage" label="Management" [count]="3" countLabel="3 open" isCollapsible [(isOpen)]="open" [isCollapsed]="collapsed()">
        @if (g.isFoldable()) {
          <button type="button" class="toggle" [attr.aria-expanded]="g.current()" [attr.aria-controls]="g.contentId" (click)="g.toggle()">
            <span [id]="g.labelId">{{ g.label() }}</span> <span aria-hidden="true">{{ g.count() }}</span><span class="count-text">, {{ g.countText() }}</span>
          </button>
        } @else {
          <span [id]="g.labelId">{{ g.label() }}</span>
        }
        <div [id]="g.contentId" [attr.inert]="g.isExpanded() ? null : ''">
          <a oporButtonPrimitive oporNavItemPrimitive class="actions" href="#actions" label="Actions" [isCurrent]="current()">Actions</a>
        </div>
      </div>
    </nav>
  `,
})
class Host {
  readonly open = signal(true);
  readonly current = signal(false);
  readonly collapsed = signal<boolean | undefined>(undefined);
}

async function setup() {
  outer.set(false);
  const fixture = TestBed.createComponent(Host);
  document.body.appendChild(fixture.nativeElement);
  await fixture.whenStable();
  const el = fixture.nativeElement as HTMLElement;
  const q = (s: string) => el.querySelector(s) as HTMLElement;
  return { fixture, el, host: fixture.componentInstance, q };
}

describe('OporNavGroupPrimitive', () => {
  afterEach(() => (document.body.innerHTML = ''));

  it('is a group named by its heading; without a label it only groups', async () => {
    const { q } = await setup();
    const manage = q('.manage');
    expect(manage.getAttribute('role')).toBe('group');
    expect(document.getElementById(manage.getAttribute('aria-labelledby') ?? '')?.textContent).toBe('Management');
    expect(q('.main').hasAttribute('aria-labelledby')).toBe(false);
    expect(q('.count-text').textContent).toBe(', 3 open');
  });

  it('a collapsible heading folds the rows: aria-expanded, aria-controls and [(isOpen)]', async () => {
    const { q, fixture, host } = await setup();
    const toggle = q('.toggle');
    expect(toggle.getAttribute('aria-expanded')).toBe('true');
    expect(document.getElementById(toggle.getAttribute('aria-controls') ?? '')?.contains(q('.actions'))).toBe(true);
    toggle.click();
    await fixture.whenStable();
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    expect(host.open()).toBe(false);
    expect(q('.manage').hasAttribute('data-open')).toBe(false);
  });

  it('opens when one of its items becomes current, so the page you are on is never folded away', async () => {
    const { q, fixture, host } = await setup();
    q('.toggle').click();
    await fixture.whenStable();
    expect(q('.toggle').getAttribute('aria-expanded')).toBe('false');
    host.current.set(true);
    await fixture.whenStable();
    expect(q('.toggle').getAttribute('aria-expanded')).toBe('true');
    expect(q('.manage').hasAttribute('data-open')).toBe(true);
  });

  it('folded from code with focus inside, focus moves to the heading', async () => {
    const { q, fixture, host } = await setup();
    q('.actions').focus();
    host.open.set(false);
    await fixture.whenStable();
    expect(document.activeElement).toBe(q('.toggle'));
  });

  it('collapses its items: its own setting, else the menu around it; collapsed, nothing folds', async () => {
    const { q, fixture, host } = await setup();
    outer.set(true);
    await fixture.whenStable();
    expect(q('.home').getAttribute('aria-label')).toBe('Home');
    expect(q('.actions').getAttribute('aria-label')).toBe('Actions');
    expect(q('.toggle')).toBeNull();
    expect(q('.manage').hasAttribute('data-open')).toBe(true);
    host.collapsed.set(false);
    await fixture.whenStable();
    expect(q('.actions').hasAttribute('aria-label')).toBe(false);
    expect(q('.home').getAttribute('aria-label')).toBe('Home');
  });

  it('has no axe violations, open, folded and collapsed', async () => {
    const { el, q, fixture } = await setup();
    await expect(el).toHaveNoAxeViolations();
    q('.toggle').click();
    await fixture.whenStable();
    await expect(el).toHaveNoAxeViolations();
    outer.set(true);
    await fixture.whenStable();
    await expect(el).toHaveNoAxeViolations();
  });
});
