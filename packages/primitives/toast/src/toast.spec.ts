import { Component, ElementRef, afterNextRender, inject, input, signal, viewChild } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { OporI18n } from '@opor/primitives/i18n';
import { OPOR_TOAST_MS, oporInertBackground } from '@opor/primitives/core';
import { OporToastService, OporToasterPrimitive } from './toast';

@Component({
  selector: 'test-toaster',
  hostDirectives: [OporToasterPrimitive],
  template: `
    <div #region class="region" [id]="t.regionId" [attr.data-which]="which()">
      <span class="polite" role="status">{{ t.said() && !t.said()?.isAlert ? t.said()?.message : '' }}</span>
      <span class="alert" role="alert">{{ t.said()?.isAlert ? t.said()?.message : '' }}</span>
      @if (t.isActive()) {
        @for (toast of t.shown(); track toast.id) {
          <!-- eslint-disable-next-line @angular-eslint/template/interactive-supports-focus -->
          <div
            [attr.data-opor-toast]="toast.id"
            [attr.data-opor-leaving]="t.isLeaving(toast) ? '' : null"
            (mouseenter)="t.pointerEnter()"
            (mouseleave)="t.pointerLeave()"
            (focusin)="t.focusIn($event)"
            (focusout)="t.focusOut($event)"
            (keydown)="t.keydown($event, toast)"
          >
            <span class="msg">{{ toast.message }}</span>
            @if (toast.action) {
              <span class="hint">{{ t.actionHint() }}</span>
              <button type="button" class="act" (click)="t.act()">{{ toast.action.label }}</button>
            }
            @if (toast.isPersistent) {
              <button type="button" class="close" aria-label="Dismiss" (click)="t.dismiss()">×</button>
            }
          </div>
        }
      }
    </div>
  `,
})
class TestToaster {
  protected readonly t = inject(OporToasterPrimitive);
  readonly which = input('');
  private readonly region = viewChild.required<ElementRef<HTMLElement>>('region');
  constructor() {
    afterNextRender(() => this.t.attach(this.region().nativeElement));
  }
}

@Component({
  imports: [TestToaster],
  template: `
    <button type="button" class="page">Delete</button>
    <test-toaster which="first" />
    @if (second()) {
      <test-toaster which="second" />
    }
  `,
})
class Host {
  readonly second = signal(false);
}

async function setup() {
  const fixture = TestBed.createComponent(Host);
  document.body.appendChild(fixture.nativeElement);
  await fixture.whenStable();
  const el = fixture.nativeElement as HTMLElement;
  const service = TestBed.inject(OporToastService);
  const stable = () => fixture.whenStable();
  return { fixture, el, service, stable, region: () => document.querySelector('.region:has([data-opor-toast])') as HTMLElement | null };
}

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

const shortcut = (target: EventTarget = document.body) =>
  target.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyT', key: 'T', altKey: true, shiftKey: true, bubbles: true, cancelable: true }));

describe('OporToasterPrimitive', () => {
  afterEach(() => {
    TestBed.inject(OporToastService).dismiss();
    document.body.innerHTML = '';
  });

  it('renders the toast in the first Toaster mounted; the message is said politely, after a short delay', async () => {
    const { service, stable, fixture } = await setup();
    fixture.componentInstance.second.set(true);
    await stable();
    service.show('Link copied');
    await stable();
    const toasts = document.querySelectorAll('[data-opor-toast]');
    expect(toasts.length).toBe(1);
    expect(toasts[0].closest('.region')?.getAttribute('data-which')).toBe('first');
    // The buttons are never inside a live region
    expect(toasts[0].closest('[role="status"], [role="alert"]')).toBeNull();
    expect(document.querySelector('[data-which=first] .polite')?.textContent).toBe('');
    await wait(150);
    await stable();
    expect(document.querySelector('[data-which=first] .polite')?.textContent).toBe('Link copied');
    expect(document.querySelector('[data-which=first] .alert')?.textContent).toBe('');
  });

  it('a red toast is said in the alert region', async () => {
    const { service, stable } = await setup();
    service.show('Could not save', { tone: 'red' });
    await wait(150);
    await stable();
    expect(document.querySelector('.alert')?.textContent).toBe('Could not save');
    expect(document.querySelector('.polite')?.textContent).toBe('');
  });

  it('plain toasts stay 5 seconds by default', () => {
    expect(OPOR_TOAST_MS).toBe(5000);
  });

  it('a plain toast times out; one with an action stays and reads the shortcut hint', async () => {
    const { service, stable } = await setup();
    service.show('Saved', { duration: 20 });
    await stable();
    expect(document.querySelector('.msg')?.textContent).toBe('Saved');
    expect(document.querySelector('.hint')).toBeNull();
    await wait(400);
    await stable();
    expect(document.querySelector('[data-opor-toast]:not([data-opor-leaving])')).toBeNull();
    service.show('Workflow deleted', { action: { label: 'Undo', run: () => undefined }, duration: 20 });
    await wait(200);
    await stable();
    expect(document.querySelector('[data-opor-toast]:not([data-opor-leaving]) .msg')?.textContent).toBe('Workflow deleted');
    expect(document.querySelector('.hint')?.textContent).toBe('Press Alt+Shift+T to reach it.');
  });

  it('the hint follows the language of OporI18n', async () => {
    const { service, stable } = await setup();
    TestBed.inject(OporI18n).locale.set('es');
    service.show('Borrado', { action: { label: 'Deshacer', run: () => undefined } });
    await stable();
    expect(document.querySelector('.hint')?.textContent).toBe('Pulsa Alt+Mayús+T para llegar a ella.');
    TestBed.inject(OporI18n).locale.set('en');
  });

  it('Alt+Shift+T focuses the action; running it closes the toast and puts focus back', async () => {
    const { el, service, stable } = await setup();
    const run = jest.fn();
    const page = el.querySelector<HTMLElement>('.page');
    page?.focus();
    service.show('Workflow deleted', { action: { label: 'Undo', run } });
    await stable();
    shortcut(page ?? document.body);
    expect(document.activeElement?.classList.contains('act')).toBe(true);
    (document.activeElement as HTMLElement).click();
    await stable();
    expect(run).toHaveBeenCalledTimes(1);
    expect(service.current()).toBeNull();
    expect(document.activeElement).toBe(page);
  });

  it('the shortcut does not move focus, and the hint is not read, while a modal dialog is open', async () => {
    const { el, service, stable } = await setup();
    const modal = document.createElement('div');
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    modal.setAttribute('aria-label', 'Settings');
    document.body.appendChild(modal);
    await new Promise((r) => setTimeout(r));
    const page = el.querySelector<HTMLElement>('.page');
    page?.focus();
    service.show('Workflow deleted', { action: { label: 'Undo', run: () => undefined } });
    await wait(150);
    await stable();
    expect(shortcut(page ?? document.body)).toBe(true);
    expect(document.activeElement).toBe(page);
  });

  it('the shortcut does nothing when there is no toast', async () => {
    await setup();
    expect(shortcut()).toBe(true); // not prevented: dispatchEvent returns true
  });

  it('Escape closes a toast that does not time out, from inside it', async () => {
    const { service, stable } = await setup();
    service.show('Could not save', { tone: 'red' });
    await stable();
    const close = document.querySelector<HTMLElement>('.close');
    close?.focus();
    close?.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
    await stable();
    expect(service.current()).toBeNull();
  });

  it('while a modal dialog is open it owns the region (aria-owns), which is not made inert; Escape closes the toast', async () => {
    const { el, service, stable } = await setup();
    const modal = document.createElement('div');
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    modal.setAttribute('aria-label', 'Settings');
    document.body.appendChild(modal);
    await new Promise((r) => setTimeout(r));
    service.show('Copied', { tone: 'neutral' });
    await stable();
    const region = document.querySelector('[data-which=first]') as HTMLElement;
    // The region is a direct child of body with aria-live: the inert background leaves it out
    expect(region.parentElement).toBe(document.body);
    expect(region.getAttribute('aria-live')).toBe('off');
    expect(modal.getAttribute('aria-owns')).toBe(region.id);
    const release = oporInertBackground(modal);
    expect(region.hasAttribute('inert')).toBe(false);
    expect(el.hasAttribute('inert')).toBe(true);
    release();
    // The toast is outside the dialog's DOM: Escape on it closes the toast, not the dialog
    service.show('Failed', { tone: 'red' });
    await stable();
    region.querySelector('.close')?.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
    expect(service.current()).toBeNull();
    modal.remove();
    await new Promise((r) => setTimeout(r));
    await stable();
    expect(modal.hasAttribute('aria-owns')).toBe(false);
  });

  it('has no axe violations with a toast and its buttons', async () => {
    const { service, stable } = await setup();
    service.show('Workflow deleted', { action: { label: 'Undo', run: () => undefined } });
    await stable();
    await expect(document.querySelector('[data-which=first]')).toHaveNoAxeViolations();
  });
});
