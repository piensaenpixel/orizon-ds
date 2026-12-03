import { Component, type TemplateRef, afterNextRender, signal, viewChild } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideOporI18n } from '@opor/primitives/i18n';
import { OporPopoverPanelPrimitive, OporPopoverPrimitive, OporPopoverTriggerPrimitive, OporToggletipPrimitive } from './popover';

@Component({
  imports: [OporPopoverPrimitive, OporPopoverPanelPrimitive, OporPopoverTriggerPrimitive, OporToggletipPrimitive],
  template: `
    <button type="button" class="before">Before</button>
    <button type="button" class="trigger" [oporPopoverTriggerPrimitive]="p.target">Schedule</button>
    <button type="button" class="after">After</button>
    <div oporPopoverPrimitive #p="oporPopoverPrimitive" [title]="title()" label="Schedule options" [(isOpen)]="open">
      <ng-template #panel>
        <div oporPopoverPanelPrimitive>
          <div data-opor-popover-head>
            @if (p.title()) {
              <h2 [id]="p.titleId">{{ p.title() }}</h2>
            }
            <button type="button" class="close" (click)="p.close()">{{ p.messages().close }}</button>
          </div>
          <input class="first" aria-label="Time" />
          <button type="button" class="last">Save</button>
        </div>
      </ng-template>
    </div>
    <span oporToggletipPrimitive label="About Preview" [(isOpen)]="tip"></span>
  `,
})
class Host {
  readonly open = signal(false);
  readonly tip = signal(false);
  readonly title = signal<string | undefined>('Schedule');
  changes: boolean[] = [];
  private readonly popover = viewChild.required(OporPopoverPrimitive);
  private readonly panel = viewChild.required<TemplateRef<unknown>>('panel');
  readonly toggletip = viewChild.required(OporToggletipPrimitive);
  constructor() {
    afterNextRender(() => {
      this.popover().useTemplate(() => this.panel());
      this.popover().isOpenChange.subscribe((v) => this.changes.push(v));
    });
  }
}

const key = (el: Element, k: string, extra: KeyboardEventInit = {}) => {
  const event = new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true, ...extra });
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
  const dialog = () => document.querySelector('[role="dialog"]') as HTMLElement | null;
  const settle = async () => {
    await fixture.whenStable();
    await wait();
    await fixture.whenStable();
  };
  const open = async () => {
    trigger.focus();
    trigger.click();
    await settle();
    return dialog() as HTMLElement;
  };
  return { fixture, host: fixture.componentInstance, el, trigger, dialog, open, settle };
}

describe('OporPopoverPrimitive', () => {
  afterEach(() => document.querySelectorAll('.cdk-overlay-container').forEach((n) => n.remove()));

  it('wires the trigger; the dialog is named by its title and focus skips the head', async () => {
    const { trigger, open, host } = await setup();
    expect(trigger.getAttribute('aria-haspopup')).toBe('dialog');
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
    const dialog = await open();
    expect(host.changes).toEqual([true]);
    expect(trigger.getAttribute('aria-expanded')).toBe('true');
    expect(trigger.getAttribute('aria-controls')).toBe(dialog.id);
    expect(document.getElementById(String(dialog.getAttribute('aria-labelledby')))?.textContent).toBe('Schedule');
    expect(dialog.getAttribute('aria-label')).toBeNull();
    expect(document.activeElement?.classList.contains('first')).toBe(true);
  });

  it('without a title it is named by its label', async () => {
    const { open, host, settle } = await setup();
    host.title.set(undefined);
    await settle();
    const dialog = await open();
    expect(dialog.getAttribute('aria-label')).toBe('Schedule options');
    expect(dialog.getAttribute('aria-labelledby')).toBeNull();
  });

  it('Escape closes it and gives focus back; it emits isOpenChange(false)', async () => {
    const { open, trigger, host, settle } = await setup();
    await open();
    const esc = key(document.activeElement as Element, 'Escape');
    expect(esc.defaultPrevented).toBe(true);
    await settle();
    expect(host.open()).toBe(false);
    expect(host.changes).toEqual([true, false]);
    expect(document.activeElement).toBe(trigger);
  });

  it('Tab out of its last control moves on from the trigger; Shift+Tab out of the first goes back to it', async () => {
    const { open, el, host, settle, trigger } = await setup();
    let dialog = await open();
    (dialog.querySelector('.last') as HTMLElement).focus();
    key(document.activeElement as Element, 'Tab');
    await settle();
    expect(host.open()).toBe(false);
    expect(document.activeElement).toBe(el.querySelector('.after'));
    dialog = await open();
    (dialog.querySelector('.close') as HTMLElement).focus();
    key(document.activeElement as Element, 'Tab', { shiftKey: true });
    await settle();
    expect(host.open()).toBe(false);
    expect(document.activeElement).toBe(trigger);
  });

  it('a click outside closes it without moving focus to the trigger', async () => {
    const { open, el, host, settle } = await setup();
    await open();
    const after = el.querySelector('.after') as HTMLElement;
    after.focus();
    document.body.dispatchEvent(new MouseEvent('pointerdown', { bubbles: true }));
    after.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    await settle();
    expect(host.open()).toBe(false);
    expect(document.activeElement).toBe(after);
  });

  it('binding isOpen opens and closes it without emitting', async () => {
    const { host, dialog, settle } = await setup();
    host.open.set(true);
    await settle();
    expect(dialog()).toBeTruthy();
    host.open.set(false);
    await settle();
    await wait(200);
    expect(dialog()).toBeNull();
    expect(host.changes).toEqual([]);
  });

  it('reads the close string in the current language', async () => {
    const { open } = await setup('es');
    const dialog = await open();
    expect(dialog.querySelector('.close')?.textContent).toBe('Cerrar');
  });

  it('the Toggletip holds its open state and label', async () => {
    const { host, settle } = await setup();
    const tip = host.toggletip();
    expect(tip.label()).toBe('About Preview');
    tip.setOpen(true);
    await settle();
    expect(host.tip()).toBe(true);
    expect(tip.isShown()).toBe(true);
  });

  it('has no axe violations, closed and open', async () => {
    const { el, open } = await setup();
    await expect(el).toHaveNoAxeViolations();
    await expect(await open()).toHaveNoAxeViolations();
  });
});
