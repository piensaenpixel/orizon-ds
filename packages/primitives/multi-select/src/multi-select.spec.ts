import { Component, type TemplateRef, afterNextRender, signal, viewChild } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { OporFieldPrimitive } from '@opor/primitives/field';
import { provideOporI18n } from '@opor/primitives/i18n';
import {
  OPOR_MULTI_SELECT_ALL,
  OporMultiSelectOptionPrimitive,
  OporMultiSelectPanelPrimitive,
  OporMultiSelectPrimitive,
  OporMultiSelectTriggerPrimitive,
} from './multi-select';

@Component({
  imports: [
    OporMultiSelectPrimitive,
    OporMultiSelectTriggerPrimitive,
    OporMultiSelectPanelPrimitive,
    OporMultiSelectOptionPrimitive,
    OporFieldPrimitive,
    ReactiveFormsModule,
  ],
  template: `
    <div oporMultiSelectPrimitive #ms="oporMultiSelectPrimitive" label="Schemas" unit="schemas" [options]="options" [(value)]="value" [(isOpen)]="open">
      <button oporMultiSelectTriggerPrimitive class="trigger"><span [id]="ms.valueId">{{ ms.text() }}</span></button>
      <ng-template #panel>
        <div oporMultiSelectPanelPrimitive>
          <input [attr.aria-label]="ms.searchLabel()" [value]="ms.query()" (input)="ms.query.set($any($event.target).value)" />
          <button [oporMultiSelectOptionPrimitive]="all">{{ ms.allText() }}</button>
          @for (o of ms.filtered(); track o.index) {
            <button [oporMultiSelectOptionPrimitive]="o.index">{{ o.label }}</button>
          }
        </div>
      </ng-template>
    </div>
    <button type="button" class="after">After</button>
    <div oporFieldPrimitive #f="oporFieldPrimitive" label="Owners">
      <span [id]="f.labelId">Owners</span>
      <div oporMultiSelectPrimitive #own="oporMultiSelectPrimitive" [options]="owners" [formControl]="control">
        <button oporMultiSelectTriggerPrimitive class="owners"><span [id]="own.valueId">{{ own.text() }}</span></button>
      </div>
    </div>
  `,
})
class Host {
  readonly all = OPOR_MULTI_SELECT_ALL;
  readonly options = ['CORE', 'BATCH', 'HR', { value: 'AUDIT', label: 'AUDIT', disabled: true }];
  readonly owners = ['ana', 'luis', 'eva'];
  readonly value = signal<string[]>([]);
  readonly open = signal(false);
  readonly control = new FormControl<string[]>(['luis']);
  readonly ms = viewChild.required<OporMultiSelectPrimitive>('ms');
  readonly own = viewChild.required<OporMultiSelectPrimitive>('own');
  private readonly panel = viewChild.required<TemplateRef<unknown>>('panel');
  constructor() {
    afterNextRender(() => this.ms().useTemplate(() => this.panel()));
  }
}

const key = (el: Element, k: string) => {
  const event = new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true });
  el.dispatchEvent(event);
  return event;
};
const wait = (ms = 0) => new Promise((r) => setTimeout(r, ms));

async function setup(locale = 'en') {
  TestBed.configureTestingModule({ providers: [provideOporI18n({ locale })] });
  const fixture = TestBed.createComponent(Host);
  document.body.appendChild(fixture.nativeElement);
  await fixture.whenStable();
  const el = fixture.nativeElement as HTMLElement;
  const trigger = el.querySelector('.trigger') as HTMLButtonElement;
  const panel = () => document.querySelector('[role="dialog"]') as HTMLElement | null;
  const settle = async () => {
    await fixture.whenStable();
    await wait();
    await fixture.whenStable();
  };
  const open = async () => {
    trigger.focus();
    trigger.click();
    await settle();
    return panel() as HTMLElement;
  };
  const option = (text: string) => Array.from(panel()?.querySelectorAll<HTMLElement>('[role="checkbox"]') ?? []).find((o) => o.textContent?.trim() === text) as HTMLElement;
  return { fixture, host: fixture.componentInstance, el, trigger, panel, open, settle, option };
}

describe('OporMultiSelectPrimitive', () => {
  afterEach(() => document.querySelectorAll('.cdk-overlay-container').forEach((n) => n.remove()));

  it('names the button by its label and what is ticked, and opens a named dialog with focus in the search', async () => {
    const { trigger, open, host } = await setup();
    expect(trigger.getAttribute('aria-haspopup')).toBe('dialog');
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
    expect(trigger.getAttribute('aria-label')).toBe('Schemas, All');
    const panel = await open();
    expect(host.open()).toBe(true);
    expect(trigger.getAttribute('aria-expanded')).toBe('true');
    expect(trigger.getAttribute('aria-controls')).toBe(panel.id);
    expect(panel.getAttribute('aria-label')).toBe('Choose Schemas');
    expect(document.activeElement?.tagName).toBe('INPUT');
    expect(document.activeElement?.getAttribute('aria-label')).toBe('Search schemas');
  });

  it('ticks and unticks; All empties the list; the button shows two labels and how many more', async () => {
    const { open, host, option, settle, trigger } = await setup();
    await open();
    expect(option('All').getAttribute('aria-checked')).toBe('true');
    option('CORE').click();
    option('BATCH').click();
    await settle();
    expect(host.value()).toEqual(['CORE', 'BATCH']);
    expect(option('All').getAttribute('aria-checked')).toBe('false');
    expect(option('CORE').getAttribute('aria-checked')).toBe('true');
    expect(host.ms().text()).toBe('CORE, BATCH');
    option('HR').click();
    await settle();
    expect(host.ms().text()).toBe('CORE, BATCH +1');
    expect(trigger.getAttribute('aria-label')).toBe('Schemas, CORE, BATCH +1');
    option('CORE').click();
    await settle();
    expect(host.value()).toEqual(['BATCH', 'HR']);
    option('All').click();
    await settle();
    expect(host.value()).toEqual([]);
  });

  it('All when it is already All emits nothing', async () => {
    const { open, host, option, settle } = await setup();
    const changes: string[][] = [];
    host.ms().valueChange.subscribe((v) => changes.push(v));
    await open();
    option('All').click();
    await settle();
    expect(changes).toEqual([]);
    option('HR').click();
    await settle();
    expect(changes).toEqual([['HR']]);
  });

  it('a disabled option stays focusable but does not tick', async () => {
    const { open, host, option, settle } = await setup();
    await open();
    const audit = option('AUDIT');
    expect(audit.getAttribute('aria-disabled')).toBe('true');
    audit.click();
    await settle();
    expect(host.value()).toEqual([]);
  });

  it('filters by the search text', async () => {
    const { open, host, panel, settle } = await setup();
    await open();
    host.ms().query.set('co');
    await settle();
    const labels = Array.from(panel()?.querySelectorAll('[role="checkbox"]') ?? []).map((o) => o.textContent?.trim());
    expect(labels).toEqual(['All', 'CORE']);
  });

  it('arrows move between the search and the options; letters jump between options', async () => {
    const { open, panel } = await setup();
    await open();
    key(document.activeElement as Element, 'ArrowDown');
    expect(document.activeElement?.textContent?.trim()).toBe('All');
    key(document.activeElement as Element, 'ArrowDown');
    expect(document.activeElement?.textContent?.trim()).toBe('CORE');
    key(document.activeElement as Element, 'h');
    expect(document.activeElement?.textContent?.trim()).toBe('HR');
    for (let i = 0; i < 4; i++) key(document.activeElement as Element, 'ArrowUp');
    expect(document.activeElement?.tagName).toBe('INPUT');
    expect(panel()).not.toBeNull();
  });

  it('Escape closes it and gives focus back to the button', async () => {
    const { open, settle, host, trigger } = await setup();
    await open();
    key(document.activeElement as Element, 'Escape');
    await settle();
    expect(host.open()).toBe(false);
    expect(document.activeElement).toBe(trigger);
  });

  it('ArrowDown on the button opens it; a bound isOpen opens and closes it', async () => {
    const { trigger, settle, host, panel } = await setup();
    trigger.focus();
    key(trigger, 'ArrowDown');
    await settle();
    expect(panel()).not.toBeNull();
    host.open.set(false);
    await settle();
    await wait(300);
    expect(panel()).toBeNull();
    host.open.set(true);
    await settle();
    expect(panel()).not.toBeNull();
  });

  it('works as a form control inside a Field, named by the label and what is ticked', async () => {
    const { el, host, settle, fixture } = await setup();
    const owners = el.querySelector('.owners') as HTMLButtonElement;
    const ids = owners.getAttribute('aria-labelledby')?.split(' ') ?? [];
    expect(ids.map((id) => document.getElementById(id)?.textContent?.trim())).toEqual(['Owners', 'luis']);
    expect(owners.getAttribute('aria-label')).toBeNull();
    host.own().toggle(0);
    expect(host.control.value).toEqual(['luis', 'ana']);
    host.control.disable();
    await settle();
    expect(owners.disabled).toBe(true);
    host.control.setValue([]);
    fixture.detectChanges();
    expect(host.own().isAll()).toBe(true);
  });

  it('speaks Spanish', async () => {
    const { trigger } = await setup('es');
    expect(trigger.getAttribute('aria-label')).toBe('Schemas, Todos');
  });
});
