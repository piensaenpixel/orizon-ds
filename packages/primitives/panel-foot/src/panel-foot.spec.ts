import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { OporAnnouncer } from '@opor/primitives/core';
import { OporI18n } from '@opor/primitives/i18n';
import { OporFootFormPrimitive, OporResultSwapPrimitive } from './panel-foot';

@Component({
  imports: [OporResultSwapPrimitive, OporFootFormPrimitive],
  template: `
    <div class="swap" oporResultSwapPrimitive [swapKey]="key()" [announce]="announce()">
      @if (key() === 'idle') {
        <button id="go" (click)="key.set('done')">Go</button>
      } @else {
        <span>Done</span>
      }
    </div>
    <div class="off" oporResultSwapPrimitive></div>
    <form oporFootFormPrimitive #f="oporFootFormPrimitive" aria-label="Rename" [isSubmittable]="isSubmittable()" [isCancelable]="isCancelable()" (submitted)="submits = submits + 1" (cancelled)="cancels = cancels + 1">
      <input type="hidden" />
      <input id="name" aria-label="Name" />
      <button type="submit" [attr.lang]="f.submitLang()">{{ f.submitName() }}</button>
      <button type="button" (click)="f.cancel()">{{ f.cancelName() }}</button>
    </form>
  `,
})
class Host {
  readonly key = signal<string | undefined>('idle');
  readonly announce = signal<string | undefined>('Done, saved');
  readonly isSubmittable = signal(true);
  readonly isCancelable = signal(true);
  submits = 0;
  cancels = 0;
}

async function setup() {
  const fixture = TestBed.createComponent(Host);
  document.body.appendChild(fixture.nativeElement);
  await fixture.whenStable();
  return { fixture, host: fixture.componentInstance, el: fixture.nativeElement as HTMLElement };
}

const settle = async (fixture: { whenStable(): Promise<unknown> }) => {
  await fixture.whenStable();
  await new Promise((r) => setTimeout(r));
};
const escape = () => new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true });

describe('OporResultSwapPrimitive', () => {
  afterEach(() => document.body.replaceChildren());

  it('takes tabindex -1 only while it has a key', async () => {
    const { el, fixture, host } = await setup();
    expect(el.querySelector('.swap')?.getAttribute('tabindex')).toBe('-1');
    expect(el.querySelector('.off')?.hasAttribute('tabindex')).toBe(false);
    host.key.set(undefined);
    await fixture.whenStable();
    expect(el.querySelector('.swap')?.hasAttribute('tabindex')).toBe(false);
  });

  it('a new key: focus goes to the new content (the host) and announce is said', async () => {
    const { el, fixture } = await setup();
    const spy = jest.spyOn(TestBed.inject(OporAnnouncer), 'announce');
    const go = el.querySelector('#go') as HTMLButtonElement;
    go.focus();
    go.click();
    await settle(fixture);
    expect(document.activeElement).toBe(el.querySelector('.swap'));
    expect(spy).toHaveBeenCalledTimes(1);
    expect(spy.mock.calls[0][0]).toBe('Done, saved');
  });
});

describe('OporFootFormPrimitive', () => {
  afterEach(() => document.body.replaceChildren());

  it('focuses its first field (not a hidden one) once rendered', async () => {
    await setup();
    expect(document.activeElement?.id).toBe('name');
  });

  it('submits only while isSubmittable, and never reloads', async () => {
    const { el, fixture, host } = await setup();
    const form = el.querySelector('form') as HTMLFormElement;
    const submit = new Event('submit', { cancelable: true });
    form.dispatchEvent(submit);
    expect(submit.defaultPrevented).toBe(true);
    expect(host.submits).toBe(1);
    host.isSubmittable.set(false);
    await fixture.whenStable();
    form.dispatchEvent(new Event('submit', { cancelable: true }));
    expect(host.submits).toBe(1);
  });

  it('Escape cancels and stops there; not when it cannot be cancelled', async () => {
    const { el, fixture, host } = await setup();
    const input = el.querySelector('#name') as HTMLInputElement;
    const outside = jest.fn();
    document.addEventListener('keydown', outside);
    input.dispatchEvent(escape());
    expect(host.cancels).toBe(1);
    expect(outside).not.toHaveBeenCalled();
    host.isCancelable.set(false);
    await fixture.whenStable();
    input.dispatchEvent(escape());
    (el.querySelectorAll('button')[2] as HTMLButtonElement).click();
    expect(host.cancels).toBe(1);
    expect(outside).toHaveBeenCalledTimes(1);
    document.removeEventListener('keydown', outside);
  });

  it('Save and Cancel follow OporI18n', async () => {
    const { el, fixture } = await setup();
    const texts = () => Array.from(el.querySelectorAll('form button')).map((b) => b.textContent);
    expect(texts()).toEqual(['Save', 'Cancel']);
    TestBed.inject(OporI18n).locale.set('es');
    await fixture.whenStable();
    expect(texts()).toEqual(['Guardar', 'Cancelar']);
  });

  it('has no axe violations', async () => {
    const { el } = await setup();
    await expect(el).toHaveNoAxeViolations();
  });
});
