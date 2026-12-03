import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { OporAvatarHarness, OporUserItemHarness } from '@opor/ui/avatar/testing';
import { OporAvatar, OporUserItem, oporInitials } from './avatar';

@Component({
  imports: [OporAvatar, OporUserItem],
  template: `
    <opor-avatar [name]="name()" label="Grace Hopper" />
    <opor-avatar name="Acme Bank" shape="square" size="sm" />
    <opor-user-item name="Ada Lovelace" email="ada.lovelace@example.com"><span class="badge">You</span></opor-user-item>
    <opor-user-item name="Alan Turing" isBare />
  `,
})
class Host {
  readonly name = signal('Grace Hopper');
}

async function setup() {
  const fixture = TestBed.createComponent(Host);
  await fixture.whenStable();
  return { fixture, host: fixture.componentInstance, loader: TestbedHarnessEnvironment.loader(fixture), el: fixture.nativeElement as HTMLElement };
}

describe('OporAvatar and OporUserItem', () => {
  it('oporInitials takes the first letter of the first two words, upper case', () => {
    expect(oporInitials('grace brewster hopper')).toBe('GB');
    expect(oporInitials('  Ada ')).toBe('A');
    expect(oporInitials('')).toBe('');
    expect(oporInitials('élise ñúñez')).toBe('ÉÑ');
  });

  it('an avatar with a label is an image named by it; without one it is decoration', async () => {
    const { fixture, host, loader } = await setup();
    const named = await loader.getHarness(OporAvatarHarness.with({ label: 'Grace Hopper' }));
    expect(await named.getText()).toBe('GH');
    expect(await named.isDecorative()).toBe(false);
    expect(await named.getSize()).toBe('md');
    expect(await named.getShape()).toBe('circle');
    host.name.set('Alan Turing');
    await fixture.whenStable();
    expect(await named.getText()).toBe('AT');
    const square = await loader.getHarness(OporAvatarHarness.with({ text: 'AB' }));
    expect(await square.isDecorative()).toBe(true);
    expect(await square.getLabel()).toBeNull();
    expect(await square.getShape()).toBe('square');
    expect(await square.getSize()).toBe('sm');
  });

  it('a user item: a decorative avatar, the name, the email and what goes after the name', async () => {
    const { loader } = await setup();
    const ada = await loader.getHarness(OporUserItemHarness.with({ name: 'Ada Lovelace' }));
    expect(await ada.getEmail()).toBe('ada.lovelace@example.com');
    expect(await ada.getText()).toBe('You');
    expect(await (await ada.getAvatar()).isDecorative()).toBe(true);
    expect(await ada.isBare()).toBe(false);
    const alan = await loader.getHarness(OporUserItemHarness.with({ name: 'Alan Turing' }));
    expect(await alan.getEmail()).toBeNull();
    expect(await alan.isBare()).toBe(true);
  });

  it('has no axe violations', async () => {
    const { el } = await setup();
    await expect(el).toHaveNoAxeViolations();
  });
});
