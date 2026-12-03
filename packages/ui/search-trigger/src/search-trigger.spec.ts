import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import type { OporOpenState } from '@opor/primitives/core';
import { OporSearchTriggerHarness } from '@opor/ui/search-trigger/testing';
import { OporSearchTrigger } from './search-trigger';

@Component({
  imports: [OporSearchTrigger],
  template: `
    <!-- eslint-disable-next-line @angular-eslint/template/elements-content -- the component draws its text -->
    <button opor-search-trigger placeholder="Search for a detection or a SQL_ID" [shortcut]="{ code: 'KeyK', metaKey: true }" [controls]="palette" (click)="open.set(true)"></button>
    <!-- eslint-disable-next-line @angular-eslint/template/elements-content -- the component draws its text -->
    <button opor-search-trigger size="sm" [shortcut]="null"></button>
  `,
})
class Host {
  readonly open = signal(false);
  readonly palette: OporOpenState = { isShown: this.open, panelId: 'palette-1' };
}

async function setup() {
  const fixture = TestBed.createComponent(Host);
  await fixture.whenStable();
  const loader = TestbedHarnessEnvironment.loader(fixture);
  const [hero, header] = await loader.getAllHarnesses(OporSearchTriggerHarness);
  return { fixture, host: fixture.componentInstance, hero, header };
}

describe('OporSearchTrigger', () => {
  it('shows its text, the shortcut keys and its size', async () => {
    const { hero, header } = await setup();
    expect(await hero.getText()).toBe('Search for a detection or a SQL_ID');
    // ⌘ on an Apple platform, Meta elsewhere (jsdom)
    expect(await hero.getShortcutKeys()).toEqual([navigator.platform.startsWith('Mac') ? '⌘' : 'Meta', 'K']);
    expect(await hero.getKeyShortcuts()).toBe('Meta+K');
    expect(await hero.getSize()).toBe('md');
    expect(await header.getText()).toBe('Search…');
    expect(await header.getShortcutKeys()).toEqual([]);
    expect(await header.getSize()).toBe('sm');
  });

  it('says whether what it controls is open', async () => {
    const { hero, header } = await setup();
    expect(await hero.isExpanded()).toBe(false);
    await hero.click();
    expect(await hero.isExpanded()).toBe(true);
    expect(await hero.getControls()).toBe('palette-1');
    expect(await header.isExpanded()).toBeNull();
  });

  it('has no axe violations', async () => {
    const { fixture } = await setup();
    await expect(fixture.nativeElement as HTMLElement).toHaveNoAxeViolations();
  });
});
