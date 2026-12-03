import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { OporIconButtonHarness } from '@opor/ui/icon-button/testing';
import { OporIconButton, type OporIconButtonSize } from './icon-button';

@Component({
  imports: [OporIconButton],
  template: `
    <button opor-icon-button label="Close" [size]="size()" [loading]="loading()" [disabled]="disabled()" (click)="clicks = clicks + 1"><svg slot="icon" viewBox="0 0 24 24"><path d="M18 6 6 18M6 6l12 12" /></svg></button>
    <button opor-icon-button label="Copy" [description]="description()"><svg slot="icon" viewBox="0 0 24 24"><path d="M18 6 6 18M6 6l12 12" /></svg></button>
    <button opor-icon-button label="Delete step" isDanger hasTooltip="false"><svg slot="icon" viewBox="0 0 24 24"><path d="M18 6 6 18M6 6l12 12" /></svg></button>
  `,
})
class Host {
  readonly size = signal<OporIconButtonSize>('md');
  readonly loading = signal(false);
  readonly disabled = signal(false);
  readonly description = signal('Copy link to this page');
  clicks = 0;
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
    close: await loader.getHarness(OporIconButtonHarness.with({ label: 'Close' })),
    copy: await loader.getHarness(OporIconButtonHarness.with({ label: 'Copy' })),
    remove: await loader.getHarness(OporIconButtonHarness.with({ label: 'Delete step' })),
  };
}

describe('OporIconButton', () => {
  afterEach(async () => {
    (document.activeElement as HTMLElement | null)?.blur();
    await wait(200);
    document.querySelectorAll('.cdk-overlay-container').forEach((n) => n.remove());
  });

  it('is named by its label, md by default, and clicks through', async () => {
    const { close, host } = await setup();
    expect(await close.getLabel()).toBe('Close');
    expect(await close.getSize()).toBe('md');
    await close.click();
    expect(host.clicks).toBe(1);
  });

  it('follows the size', async () => {
    const { close, host } = await setup();
    for (const size of ['xs', 'sm', 'lg'] as const) {
      host.size.set(size);
      expect(await close.getSize()).toBe(size);
    }
  });

  it('shows its label in a tooltip that is not read twice', async () => {
    const { close } = await setup();
    expect(await close.getTooltipText()).toBe('Close');
    expect(await close.getDescription()).toBeNull();
  });

  it('a description that says more shows instead and is read as a description', async () => {
    const { copy, host } = await setup();
    expect(await copy.getDescription()).toBe('Copy link to this page');
    expect(await copy.getTooltipText()).toBe('Copy link to this page');
    await copy.blur();
    host.description.set('Copy');
    expect(await copy.getDescription()).toBeNull();
  });

  it('hasTooltip="false" drops the tooltip; isDanger marks it', async () => {
    const { remove } = await setup();
    expect(await remove.getTooltipText()).toBeNull();
    expect(await remove.isDanger()).toBe(true);
  });

  it('loading keeps focus and ignores clicks; disabled is native', async () => {
    const { close, host } = await setup();
    host.loading.set(true);
    expect(await close.isLoading()).toBe(true);
    await close.focus();
    expect(await close.isFocused()).toBe(true);
    await close.click();
    expect(host.clicks).toBe(0);
    host.loading.set(false);
    host.disabled.set(true);
    expect(await close.isDisabled()).toBe(true);
  });

  it('hides the icon from screen readers and has no axe violations', async () => {
    const { fixture, host, close } = await setup();
    const root = fixture.nativeElement as HTMLElement;
    expect(root.querySelector('[slot="icon"]')?.closest('[aria-hidden="true"]')).not.toBeNull();
    await expect(root).toHaveNoAxeViolations();
    await close.focus();
    await expect(root).toHaveNoAxeViolations();
    host.loading.set(true);
    await fixture.whenStable();
    await expect(root).toHaveNoAxeViolations();
  });
});
