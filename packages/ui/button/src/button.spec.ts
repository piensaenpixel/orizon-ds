import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TestKey } from '@angular/cdk/testing';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { OporAnnouncer } from '@opor/primitives/core';
import { OporButtonHarness } from '@opor/ui/button/testing';
import { OporButton, type OporButtonSize, type OporButtonVariant } from './button';

@Component({
  imports: [OporButton],
  template: `
    <button opor-button [variant]="variant()" [size]="size()" [isDanger]="isDanger()" [loading]="loading()" [disabled]="disabled()" (click)="clicks = clicks + 1">
      <svg slot="icon-start" viewBox="0 0 24 24"><path d="M12 5v14M5 12h14" /></svg>
      New workflow
    </button>
    <a opor-button href="#" [disabled]="disabled()" [loading]="linkLoading()" (click)="$event.preventDefault(); linkClicks = linkClicks + 1">Open the guide</a>
  `,
})
class Host {
  readonly variant = signal<OporButtonVariant>('primary');
  readonly size = signal<OporButtonSize>('md');
  readonly isDanger = signal(false);
  readonly loading = signal(false);
  readonly disabled = signal(false);
  readonly linkLoading = signal(false);
  clicks = 0;
  linkClicks = 0;
}

async function setup() {
  const fixture = TestBed.createComponent(Host);
  await fixture.whenStable();
  const loader = TestbedHarnessEnvironment.loader(fixture);
  return {
    fixture,
    host: fixture.componentInstance,
    button: await loader.getHarness(OporButtonHarness.with({ text: 'New workflow' })),
    link: await loader.getHarness(OporButtonHarness.with({ text: 'Open the guide' })),
    loader,
  };
}

describe('OporButton', () => {
  it('renders on native elements with the defaults: secondary, md, type="button" only on <button>', async () => {
    const { button, link } = await setup();
    expect(await button.getVariant()).toBe('primary');
    expect(await button.getSize()).toBe('md');
    expect(await button.getType()).toBe('button');
    expect(await link.isLink()).toBe(true);
    expect(await link.getVariant()).toBe('secondary');
    expect(await link.getType()).toBeNull();
  });

  it('clicks through to the consumer', async () => {
    const { button, link, host } = await setup();
    await button.click();
    await link.click();
    expect(host.clicks).toBe(1);
    expect(host.linkClicks).toBe(1);
  });

  it('writes isDanger only on ghost and secondary', async () => {
    const { button, host } = await setup();
    host.isDanger.set(true);
    expect(await button.hasDangerText()).toBe(false);
    host.variant.set('ghost');
    expect(await button.hasDangerText()).toBe(true);
    host.variant.set('secondary');
    expect(await button.hasDangerText()).toBe(true);
  });

  it('follows the size', async () => {
    const { button, host } = await setup();
    for (const size of ['xs', 'sm', 'lg'] as const) {
      host.size.set(size);
      expect(await button.getSize()).toBe(size);
    }
  });

  it('disables both elements and ignores their clicks', async () => {
    const { button, link, host, loader } = await setup();
    host.disabled.set(true);
    expect(await button.isDisabled()).toBe(true);
    expect(await link.isDisabled()).toBe(true);
    await link.click();
    expect(host.linkClicks).toBe(0);
    expect((await loader.getAllHarnesses(OporButtonHarness.with({ disabled: true }))).length).toBe(2);
  });

  it('while loading stays focusable, ignores clicks and announces it is working, without text inside the button', async () => {
    const { button, host, fixture } = await setup();
    host.loading.set(true);
    expect(await button.isLoading()).toBe(true);
    expect(await button.isDisabled()).toBe(false);
    expect(await button.getText()).toBe('New workflow');
    await button.focus();
    expect(await button.isFocused()).toBe(true);
    await button.click();
    expect(host.clicks).toBe(0);
    const el = fixture.nativeElement.querySelector('button') as HTMLElement;
    expect(el.hasAttribute('aria-busy')).toBe(false);
    expect(el.getAttribute('aria-disabled')).toBe('true');
    expect(el.textContent?.trim()).toBe('New workflow');
    await new Promise((r) => setTimeout(r, 150));
    expect(TestBed.inject(OporAnnouncer).text).toBe('Working…');
  });

  it('reports a link that is both disabled and loading as both', async () => {
    const { link, host } = await setup();
    host.disabled.set(true);
    host.linkLoading.set(true);
    expect(await link.isDisabled()).toBe(true);
    expect(await link.isLoading()).toBe(true);
  });

  it('ignores Enter on a disabled link', async () => {
    const { link, host, fixture } = await setup();
    host.disabled.set(true);
    await fixture.whenStable();
    const el = fixture.nativeElement.querySelector('a') as HTMLElement;
    const enter = new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true });
    el.dispatchEvent(enter);
    expect(enter.defaultPrevented).toBe(true);
    await link.press(TestKey.ENTER);
    expect(host.linkClicks).toBe(0);
  });

  it('marks text beside the icons, so only then the icon side takes less padding', async () => {
    const { fixture } = await setup();
    const el = fixture.nativeElement.querySelector('button') as HTMLElement;
    expect(el.hasAttribute('data-has-text')).toBe(true);
  });

  it('hides the projected icon from screen readers and has no axe violations', async () => {
    const { fixture, host } = await setup();
    const root = fixture.nativeElement as HTMLElement;
    expect(root.querySelector('[slot="icon-start"]')?.closest('[aria-hidden="true"]')).not.toBeNull();
    await expect(root).toHaveNoAxeViolations();
    host.loading.set(true);
    await fixture.whenStable();
    await expect(root).toHaveNoAxeViolations();
  });
});
