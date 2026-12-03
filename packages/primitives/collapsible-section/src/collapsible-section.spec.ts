import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { OporSectionLevelPrimitive } from '@opor/primitives/core';
import { OporCollapsibleSectionPrimitive } from './collapsible-section';

@Component({
  imports: [OporCollapsibleSectionPrimitive, OporSectionLevelPrimitive],
  template: `
    <h1>Page</h1>
    <h2>Side list</h2>
    <section [oporSectionLevel]="3">
      <div oporCollapsibleSectionPrimitive #c="oporCollapsibleSectionPrimitive" [isExpanded]="open()" [isForcedOpen]="forced()" (isExpandedChange)="changes.push($event)">
        <div role="heading" [attr.aria-level]="c.headingLevel()">
          <button
            type="button"
            [id]="c.triggerId"
            [attr.aria-expanded]="c.isShown()"
            [attr.aria-controls]="c.contentId"
            [attr.aria-disabled]="c.isForcedOpen() ? 'true' : null"
            (click)="c.toggle()"
          >
            Detections
          </button>
        </div>
        <div [id]="c.contentId" role="group" [attr.aria-labelledby]="c.triggerId" [hidden]="!c.isShown()">Unused indexes</div>
      </div>
    </section>
  `,
})
class Host {
  readonly open = signal(true);
  readonly forced = signal(false);
  readonly changes: boolean[] = [];
}

async function setup() {
  const fixture = TestBed.createComponent(Host);
  await fixture.whenStable();
  const el = fixture.nativeElement as HTMLElement;
  return { fixture, host: fixture.componentInstance, el, button: el.querySelector('button') as HTMLButtonElement, content: el.querySelector('[role=group]') as HTMLElement };
}

describe('OporCollapsibleSectionPrimitive', () => {
  it('open by default; the header is a heading of the surface’s level that controls the content', async () => {
    const { el, button, content } = await setup();
    expect(button.getAttribute('aria-expanded')).toBe('true');
    expect(button.getAttribute('aria-controls')).toBe(content.id);
    expect(content.getAttribute('aria-labelledby')).toBe(button.id);
    expect(el.querySelector('[role=heading]')?.getAttribute('aria-level')).toBe('3');
    expect(content.hidden).toBe(false);
  });

  it('a click folds and unfolds it and emits; binding the input does not emit', async () => {
    const { fixture, host, button, content } = await setup();
    button.click();
    await fixture.whenStable();
    expect(button.getAttribute('aria-expanded')).toBe('false');
    expect(content.hidden).toBe(true);
    expect(host.changes).toEqual([false]);
    button.click();
    await fixture.whenStable();
    expect(host.changes).toEqual([false, true]);
    host.open.set(false);
    await fixture.whenStable();
    expect(button.getAttribute('aria-expanded')).toBe('false');
    expect(host.changes).toEqual([false, true]);
  });

  it('forced open it stays open, says so with aria-disabled and ignores clicks', async () => {
    const { fixture, host, button } = await setup();
    host.open.set(false);
    host.forced.set(true);
    await fixture.whenStable();
    expect(button.getAttribute('aria-expanded')).toBe('true');
    expect(button.getAttribute('aria-disabled')).toBe('true');
    button.click();
    await fixture.whenStable();
    expect(button.getAttribute('aria-expanded')).toBe('true');
    expect(host.changes).toEqual([]);
  });

  it('has no axe violations, open and folded', async () => {
    const { fixture, el, button } = await setup();
    await expect(el).toHaveNoAxeViolations();
    button.click();
    await fixture.whenStable();
    await expect(el).toHaveNoAxeViolations();
  });
});
