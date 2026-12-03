import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TestKey } from '@angular/cdk/testing';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { OporOptionGroupHarness, OporOptionHarness } from '@opor/ui/option/testing';
import { OporOption, OporOptionGroup, type OporOptionGroupColumns } from './option';

@Component({
  imports: [OporOption, OporOptionGroup],
  template: `
    <opor-option-group label="Where does it run?" [columns]="columns()" [disabled]="groupDisabled()" [(value)]="where">
      <button opor-option value="cloud">
        <svg slot="icon-start" viewBox="0 0 24 24"><path d="M4 12h16" /></svg>
        Oracle Cloud
        <span slot="description">Autonomous Database or a VM in OCI</span>
      </button>
      <button opor-option value="onprem">On-premises<span slot="description">Your own data center</span></button>
      <button opor-option value="other" disabled>Another cloud<span slot="corner">Soon</span></button>
    </opor-option-group>
    <button opor-option class="single" [selected]="on()" (click)="on.set(!on())">When a metric crosses a threshold</button>
  `,
})
class Host {
  readonly where = signal<string | null | undefined>(undefined);
  readonly on = signal(false);
  readonly columns = signal<OporOptionGroupColumns>(3);
  readonly groupDisabled = signal(false);
}

async function setup() {
  const fixture = TestBed.createComponent(Host);
  await fixture.whenStable();
  const loader = TestbedHarnessEnvironment.loader(fixture);
  return {
    fixture,
    host: fixture.componentInstance,
    loader,
    group: await loader.getHarness(OporOptionGroupHarness.with({ label: 'Where does it run?' })),
    single: await loader.getHarness(OporOptionHarness.with({ text: /threshold/ })),
  };
}

describe('OporOptionGroup and OporOption', () => {
  it('reads its slots: the name without the icon, the line and the corner badge', async () => {
    const { group } = await setup();
    const [cloud, onprem, other] = await group.getOptions();
    expect(await cloud.getText()).toBe('Oracle Cloud');
    expect(await cloud.getDescription()).toBe('Autonomous Database or a VM in OCI');
    expect(await cloud.getCorner()).toBe('');
    expect(await onprem.getText()).toBe('On-premises');
    expect(await other.getCorner()).toBe('Soon');
    expect(await other.isDisabled()).toBe(true);
  });

  it('is named by its name and described by its line and badge; the icon is hidden', async () => {
    const { fixture } = await setup();
    const el = fixture.nativeElement as HTMLElement;
    const [cloud, , other] = Array.from(el.querySelectorAll<HTMLElement>('opor-option-group button'));
    const text = (ids: string | null) => (ids ?? '').split(' ').map((id) => el.querySelector(`#${id}`)?.textContent?.trim()).join(' | ');
    expect(text(cloud.getAttribute('aria-labelledby'))).toBe('Oracle Cloud');
    expect(text(cloud.getAttribute('aria-describedby'))).toBe('Autonomous Database or a VM in OCI');
    expect(text(other.getAttribute('aria-describedby'))).toBe('Soon');
    expect(other.hasAttribute('data-has-corner')).toBe(true);
    expect(cloud.querySelector('[slot="icon-start"]')?.closest('[aria-hidden="true"]')).not.toBeNull();
  });

  it('is a radio group with one Tab stop; click selects and writes [(value)]', async () => {
    const { group, host } = await setup();
    const options = await group.getOptions();
    expect(await Promise.all(options.map((o) => o.isRadio()))).toEqual([true, true, true]);
    expect(await Promise.all(options.map((o) => o.isTabStop()))).toEqual([true, false, false]);
    expect(await group.getSelected()).toBeNull();
    await group.select({ text: 'On-premises' });
    expect(host.where()).toBe('onprem');
    expect(await (await group.getSelected())?.getText()).toBe('On-premises');
    expect(await Promise.all(options.map((o) => o.isTabStop()))).toEqual([false, true, false]);
  });

  it('moves and selects with the arrows, skipping the disabled option', async () => {
    const { group, host } = await setup();
    const [cloud, onprem] = await group.getOptions();
    await cloud.focus();
    await cloud.press(TestKey.RIGHT_ARROW);
    expect(host.where()).toBe('onprem');
    expect(await onprem.isFocused()).toBe(true);
    await onprem.press(TestKey.DOWN_ARROW);
    expect(host.where()).toBe('cloud');
    expect(await cloud.isFocused()).toBe(true);
  });

  it('a disabled group disables every option', async () => {
    const { group, host } = await setup();
    host.groupDisabled.set(true);
    expect(await group.isDisabled()).toBe(true);
    expect((await group.getOptions({ disabled: true })).length).toBe(3);
  });

  it('lays the cards out in columns, clamped to 1–4', async () => {
    const { fixture, host } = await setup();
    const el = fixture.nativeElement.querySelector('opor-option-group') as HTMLElement;
    expect(el.style.getPropertyValue('--_columns')).toBe('3');
    host.columns.set(9 as OporOptionGroupColumns);
    await fixture.whenStable();
    expect(el.style.getPropertyValue('--_columns')).toBe('4');
  });

  it('on its own is a toggle button with aria-pressed', async () => {
    const { single, fixture } = await setup();
    expect(await single.isRadio()).toBe(false);
    expect(await single.isSelected()).toBe(false);
    await single.click();
    expect(await single.isSelected()).toBe(true);
    const el = fixture.nativeElement.querySelector('.single') as HTMLElement;
    expect(el.getAttribute('aria-pressed')).toBe('true');
    expect(el.hasAttribute('aria-labelledby')).toBe(false);
    expect(el.hasAttribute('aria-describedby')).toBe(false);
  });

  it('has no axe violations, empty, selected and disabled', async () => {
    const { fixture, host } = await setup();
    const root = fixture.nativeElement as HTMLElement;
    await expect(root).toHaveNoAxeViolations();
    host.where.set('cloud');
    host.on.set(true);
    await fixture.whenStable();
    await expect(root).toHaveNoAxeViolations();
    host.groupDisabled.set(true);
    await fixture.whenStable();
    await expect(root).toHaveNoAxeViolations();
  });
});
