import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { OPOR_SECTION_LEVEL } from '@opor/primitives/core';
import { OporInputPrimitive } from '@opor/primitives/input';
import { OporTogglePrimitive } from '@opor/primitives/toggle';
import { OporSettingGroupPrimitive, OporSettingRowPrimitive } from './setting';

@Component({
  selector: 'opor-test-surface',
  template: `<ng-content />`,
  providers: [{ provide: OPOR_SECTION_LEVEL, useValue: { level: signal(3) } }],
})
class Surface {}

@Component({
  imports: [OporSettingGroupPrimitive, OporSettingRowPrimitive, OporInputPrimitive, OporTogglePrimitive, Surface],
  template: `
    <div class="plain" oporSettingGroupPrimitive #plain="oporSettingGroupPrimitive" [title]="title()" isRegion>
      <h2 [id]="plain.titleId">{{ title() }}</h2>
      <div class="field" oporSettingRowPrimitive #field="oporSettingRowPrimitive" label="Webhook URL" hint="Called on every alert">
        <label [attr.for]="field.labelFor()" [id]="field.labelId">Webhook URL</label>
        <span [id]="field.hintId">Called on every alert</span>
        <input oporInputPrimitive />
      </div>
      <div class="toggle" oporSettingRowPrimitive #toggle="oporSettingRowPrimitive" label="Email" hint="A daily digest" [isChecked]="on()" (isCheckedChange)="on.set($event)">
        <label [attr.for]="toggle.labelFor()" [id]="toggle.labelId">Email</label>
        <span [id]="toggle.hintId">A daily digest</span>
        <!-- eslint-disable-next-line @angular-eslint/template/elements-content -- named by the row's <label for> -->
        <button oporTogglePrimitive [id]="toggle.toggleId" [isChecked]="toggle.checked()" (isCheckedChange)="toggle.setChecked($event)"></button>
      </div>
      <div class="several" oporSettingRowPrimitive #several="oporSettingRowPrimitive" label="Window" hint="From and to">
        <span [id]="several.labelId">Window</span>
        <span [id]="several.hintId">From and to</span>
        <input oporInputPrimitive aria-label="From" />
        <input oporInputPrimitive aria-label="To" />
      </div>
    </div>
    <opor-test-surface>
      <div class="inside" oporSettingGroupPrimitive #inside="oporSettingGroupPrimitive" title="Members"><h3 [id]="inside.titleId">Members</h3></div>
    </opor-test-surface>
    <div class="untitled" oporSettingGroupPrimitive></div>
  `,
})
class Host {
  readonly title = signal('Notifications');
  readonly on = signal(true);
}

async function setup() {
  const fixture = TestBed.createComponent(Host);
  await fixture.whenStable();
  const el = fixture.nativeElement as HTMLElement;
  const group = (cls: string) => fixture.debugElement.query((d) => d.nativeElement.classList?.contains(cls)).injector.get(OporSettingGroupPrimitive);
  return { fixture, host: fixture.componentInstance, el, group };
}

describe('OporSettingGroupPrimitive', () => {
  it('a region named by its heading only with isRegion; h2 with nothing around it, the surface level inside a dialog', async () => {
    const { el, group } = await setup();
    const plain = el.querySelector('div.plain') as HTMLElement;
    expect(plain.getAttribute('role')).toBe('region');
    expect(el.querySelector(`#${plain.getAttribute('aria-labelledby')}`)?.textContent).toBe('Notifications');
    expect(group('plain').headingLevel()).toBe(2);
    expect(group('inside').headingLevel()).toBe(3);
    expect(el.querySelector('div.untitled')?.hasAttribute('role')).toBe(false);
    const inside = el.querySelector('div.inside') as HTMLElement;
    expect(inside.hasAttribute('role')).toBe(false);
    expect(inside.hasAttribute('aria-labelledby')).toBe(false);
    expect(plain.hasAttribute('title')).toBe(false);
  });
});

describe('OporSettingRowPrimitive', () => {
  it('one control in the content is named by the title and described by the description', async () => {
    const { el } = await setup();
    const input = el.querySelector('.field input') as HTMLInputElement;
    const label = el.querySelector('.field label') as HTMLLabelElement;
    expect(label.getAttribute('for')).toBe(input.id);
    expect(input.labels?.[0]?.textContent).toBe('Webhook URL');
    expect(el.querySelector(`#${input.getAttribute('aria-describedby')}`)?.textContent).toBe('Called on every alert');
    expect(el.querySelector('.field')?.hasAttribute('role')).toBe(false);
  });

  it('isChecked brings its own Toggle: the title is its label, the description describes it, two-way', async () => {
    const { fixture, host, el } = await setup();
    const sw = el.querySelector('.toggle button') as HTMLButtonElement;
    expect(sw.labels?.[0]?.textContent).toBe('Email');
    expect(el.querySelector(`#${sw.getAttribute('aria-describedby')}`)?.textContent).toBe('A daily digest');
    expect(sw.getAttribute('aria-checked')).toBe('true');
    expect(el.querySelector('.toggle')?.hasAttribute('role')).toBe(false);
    sw.click();
    await fixture.whenStable();
    expect(host.on()).toBe(false);
    expect(sw.getAttribute('aria-checked')).toBe('false');
  });

  it('several controls: none is named by the title; the row is a group named by it', async () => {
    const { el } = await setup();
    const row = el.querySelector('.several') as HTMLElement;
    expect(row.getAttribute('role')).toBe('group');
    expect(el.querySelector(`#${row.getAttribute('aria-labelledby')}`)?.textContent).toBe('Window');
    const inputs = Array.from(row.querySelectorAll('input'));
    expect(inputs.every((i) => !i.hasAttribute('aria-labelledby') && !i.labels?.length)).toBe(true);
  });

  it('has no axe violations', async () => {
    const { el } = await setup();
    await expect(el).toHaveNoAxeViolations();
  });
});
