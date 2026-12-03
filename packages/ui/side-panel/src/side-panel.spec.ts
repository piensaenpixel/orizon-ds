import { Component, inject, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { OPOR_SECTION_LEVEL } from '@opor/primitives/core';
import { OporSidePanelHarness } from '@opor/ui/side-panel/testing';
import { OporSidePanel } from './side-panel';
import type { OporSidePanelSide } from '@opor/primitives/side-panel';

@Component({ selector: 'opor-test-level', template: `{{ ctx?.level() }}` })
class Level {
  readonly ctx = inject(OPOR_SECTION_LEVEL, { optional: true });
}

@Component({
  imports: [OporSidePanel, Level],
  template: `
    <button type="button" class="opener">Open</button>
    <opor-side-panel title="Full scan on CUENTAS" description="No clear cause" [side]="side()" [hasClose]="hasClose()" [isOpen]="open()" (isOpenChange)="changes.push($event); open.set($event)">
      <span slot="tags" class="tag">Needs analysis</span>
      <p>Finds indexes with no reads.</p>
      <opor-test-level />
      <button type="button" slot="footer" class="go">New workflow</button>
    </opor-side-panel>
    <opor-side-panel isInline title="Unused indexes" description="ora_unused_indexes">
      <p>Preview of the detection.</p>
    </opor-side-panel>
  `,
})
class Host {
  readonly open = signal(false);
  readonly side = signal<OporSidePanelSide>('end');
  readonly hasClose = signal(true);
  readonly changes: boolean[] = [];
}

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function setup() {
  const fixture = TestBed.createComponent(Host);
  document.body.appendChild(fixture.nativeElement);
  await fixture.whenStable();
  const loader = TestbedHarnessEnvironment.loader(fixture);
  const settle = async () => {
    await fixture.whenStable();
    await wait(0);
    await fixture.whenStable();
  };
  const [floating, inline] = await loader.getAllHarnesses(OporSidePanelHarness);
  return { fixture, host: fixture.componentInstance, settle, floating, inline };
}

const dialog = () => document.querySelector<HTMLElement>('[role="dialog"]') as HTMLElement;

describe('OporSidePanel', () => {
  afterEach(() => (document.body.innerHTML = ''));

  it('opens a modal dialog with its title, description, tags, body and footer; sections inside get level 3', async () => {
    const { host, floating, settle } = await setup();
    expect(await floating.isOpen()).toBe(false);
    host.open.set(true);
    await settle();
    expect(await floating.isOpen()).toBe(true);
    expect(await floating.getTitle()).toBe('Full scan on CUENTAS');
    expect(await floating.getDescription()).toBe('No clear cause');
    expect(await floating.getTagsText()).toBe('Needs analysis');
    expect(await floating.getBodyText()).toContain('Finds indexes with no reads.');
    expect(dialog().getAttribute('aria-modal')).toBe('true');
    expect(dialog().querySelector(`#${dialog().getAttribute('aria-labelledby')}`)?.textContent).toBe('Full scan on CUENTAS');
    expect(dialog().querySelector(`#${dialog().getAttribute('aria-describedby')}`)?.textContent).toBe('No clear cause');
    expect(dialog().querySelector('.foot .go')).not.toBeNull();
    expect(dialog().querySelector('opor-test-level')?.textContent).toBe('3');
    expect(await floating.getSide()).toBe('end');
  });

  it('Escape and the close button close it as the person did; focus goes back', async () => {
    const { host, floating, settle } = await setup();
    const opener = document.querySelector('.opener') as HTMLElement;
    opener.focus();
    host.open.set(true);
    await settle();
    dialog().dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
    await settle();
    await wait(200);
    expect(host.changes).toEqual([false]);
    expect(document.activeElement).toBe(opener);
    host.open.set(true);
    await settle();
    await floating.close();
    await settle();
    await wait(200);
    expect(host.changes).toEqual([false, false]);
    expect(await floating.isOpen()).toBe(false);
  });

  it('side="start" docks it on the left; hasClose=false hides the close button', async () => {
    const { host, floating, settle } = await setup();
    host.side.set('start');
    host.hasClose.set(false);
    host.open.set(true);
    await settle();
    expect(await floating.getSide()).toBe('start');
    expect(dialog().querySelector('.surface')?.hasAttribute('data-left')).toBe(true);
    expect(await floating.hasClose()).toBe(false);
  });

  it('inline: a region in the page named by its title, no dialog and no close button', async () => {
    const { inline, fixture } = await setup();
    expect(await inline.isInline()).toBe(true);
    expect(await inline.isOpen()).toBe(true);
    expect(await inline.getTitle()).toBe('Unused indexes');
    expect(await inline.hasClose()).toBe(false);
    const region = (fixture.nativeElement as HTMLElement).querySelector('opor-side-panel[data-inline] [role="region"]') as HTMLElement;
    expect(region.querySelector(`#${region.getAttribute('aria-labelledby')}`)?.textContent).toBe('Unused indexes');
    expect(dialog()).toBeNull();
  });

  it('has no axe violations, open and inline', async () => {
    const { host, settle, fixture } = await setup();
    await expect(fixture.nativeElement).toHaveNoAxeViolations();
    host.open.set(true);
    await settle();
    await expect(dialog()).toHaveNoAxeViolations();
  });
});
