import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { OporButtonPrimitive } from '@opor/primitives/button';
import { OporI18n } from '@opor/primitives/i18n';
import { OporNavGroupPrimitive } from '@opor/primitives/nav-group';
import { OporNavItemPrimitive } from '@opor/primitives/nav-item';
import { OporSidebarPrimitive } from './sidebar';

@Component({
  imports: [OporSidebarPrimitive, OporNavGroupPrimitive, OporNavItemPrimitive, OporButtonPrimitive],
  template: `
    <div oporSidebarPrimitive #s="oporSidebarPrimitive" class="menu" [(isCollapsed)]="collapsed">
      <button type="button" class="toggle" [attr.aria-label]="s.messages().collapse" [attr.aria-pressed]="s.collapsed()" (click)="s.toggle()"></button>
      <div oporNavGroupPrimitive label="Management" #g="oporNavGroupPrimitive">
        <span [id]="g.labelId">Management</span>
        <a oporButtonPrimitive oporNavItemPrimitive class="actions" href="#actions" label="Actions" [count]="2">Actions</a>
      </div>
      <a oporButtonPrimitive oporNavItemPrimitive class="settings" href="#settings" label="Settings">Settings</a>
    </div>
    <nav oporSidebarPrimitive class="native" label="Library"></nav>
  `,
})
class Host {
  collapsed = false;
}

async function setup() {
  const fixture = TestBed.createComponent(Host);
  document.body.appendChild(fixture.nativeElement);
  await fixture.whenStable();
  const el = fixture.nativeElement as HTMLElement;
  return { fixture, el, host: fixture.componentInstance, q: (s: string) => el.querySelector(s) as HTMLElement };
}

describe('OporSidebarPrimitive', () => {
  afterEach(() => (document.body.innerHTML = ''));

  it('is a navigation landmark named Main; a <nav> keeps its role; label renames it', async () => {
    const { q } = await setup();
    expect(q('.menu').getAttribute('role')).toBe('navigation');
    expect(q('.menu').getAttribute('aria-label')).toBe('Main');
    expect(q('.native').hasAttribute('role')).toBe(false);
    expect(q('.native').getAttribute('aria-label')).toBe('Library');
  });

  it('collapsing it collapses the groups and items inside; the toggle is pressed', async () => {
    const { q, fixture, host } = await setup();
    expect(q('.toggle').getAttribute('aria-pressed')).toBe('false');
    expect(q('.actions').hasAttribute('aria-label')).toBe(false);
    q('.toggle').click();
    await fixture.whenStable();
    expect(host.collapsed).toBe(true);
    expect(q('.toggle').getAttribute('aria-pressed')).toBe('true');
    expect(q('.menu').hasAttribute('data-collapsed')).toBe(true);
    expect(q('.actions').getAttribute('aria-label')).toBe('Actions, 2');
    expect(q('.settings').getAttribute('aria-label')).toBe('Settings');
  });

  it('its strings follow the language of OporI18n', async () => {
    const { q, fixture } = await setup();
    TestBed.inject(OporI18n).locale.set('es');
    await fixture.whenStable();
    expect(q('.menu').getAttribute('aria-label')).toBe('Principal');
    expect(q('.toggle').getAttribute('aria-label')).toBe('Contraer menú');
    TestBed.inject(OporI18n).locale.set('en');
  });

  it('has no axe violations, expanded and collapsed', async () => {
    const { el, q, fixture } = await setup();
    await expect(el).toHaveNoAxeViolations();
    q('.toggle').click();
    await fixture.whenStable();
    await expect(el).toHaveNoAxeViolations();
  });
});
