import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { OporAnnouncer } from '@opor/primitives/core';
import { OporI18n } from '@opor/primitives/i18n';
import { OporStepListItemPrimitive, OporStepListPrimitive, type OporStepStatus } from './step-list';

@Component({
  imports: [OporStepListPrimitive, OporStepListItemPrimitive],
  template: `
    <ol oporStepListPrimitive label="Connection checks" [isLive]="live()">
      @for (step of steps; track step; let i = $index) {
        <li oporStepListItemPrimitive #s="oporStepListItemPrimitive" [status]="statuses()[i]" [statusLabel]="i === 2 ? label() : undefined">
          {{ step }}<span class="hidden">, {{ s.statusText() }}</span>
        </li>
      }
    </ol>
    <div class="generic" oporStepListPrimitive aria-labelledby="t">
      <span id="t">Load</span>
      <div oporStepListItemPrimitive status="done">Copy</div>
    </div>
  `,
})
class Host {
  readonly steps = ['Network', 'Credentials', 'Views'];
  readonly statuses = signal<OporStepStatus[]>(['done', 'running', 'pending']);
  readonly live = signal(true);
  readonly label = signal<string | undefined>(undefined);
}

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function setup() {
  const fixture = TestBed.createComponent(Host);
  await fixture.whenStable();
  const el = fixture.nativeElement as HTMLElement;
  return { fixture, host: fixture.componentInstance, el, list: el.querySelector('ol') as HTMLElement, items: Array.from(el.querySelectorAll('li')) };
}

describe('OporStepListPrimitive and OporStepListItemPrimitive', () => {
  it('is a named list; an ol and li keep their own roles, other elements get list and listitem', async () => {
    const { el, list, items } = await setup();
    expect(list.getAttribute('aria-label')).toBe('Connection checks');
    expect(list.hasAttribute('role')).toBe(false);
    expect(items[0].hasAttribute('role')).toBe(false);
    const generic = el.querySelector('.generic') as HTMLElement;
    expect(generic.getAttribute('role')).toBe('list');
    expect(generic.querySelector('[data-status]')?.getAttribute('role')).toBe('listitem');
  });

  it('says each status in words, marks the running step as current, and carries data-status', async () => {
    const { items } = await setup();
    expect(items.map((i) => i.querySelector('.hidden')?.textContent)).toEqual([', done', ', in progress', ', pending']);
    expect(items.map((i) => i.getAttribute('aria-current'))).toEqual([null, 'step', null]);
    expect(items.map((i) => i.getAttribute('data-status'))).toEqual(['done', 'running', 'pending']);
  });

  it('statusLabel replaces the words', async () => {
    const { fixture, host, items } = await setup();
    host.label.set('3 of 5 tables');
    await fixture.whenStable();
    expect(items[2].querySelector('.hidden')?.textContent).toBe(', 3 of 5 tables');
  });

  it('with isLive it announces a step that changes status, named "Step n" without a title', async () => {
    const { fixture, host } = await setup();
    const announcer = TestBed.inject(OporAnnouncer);
    host.statuses.set(['done', 'done', 'running']);
    await fixture.whenStable();
    await wait(150);
    // Several at once: one message, the most important first
    expect(announcer.text).toBe('Step 2: done. Step 3: in progress');
  });

  it('a failure goes first, and steps back to pending are left out when something more important changed', async () => {
    const { fixture, host } = await setup();
    const announcer = TestBed.inject(OporAnnouncer);
    host.statuses.set(['error', 'pending', 'pending']);
    await fixture.whenStable();
    await wait(150);
    expect(announcer.text).toBe('Step 1: failed');
  });

  it('announces with the title given by useTitle; nothing without isLive or on the first render', async () => {
    const { fixture, host } = await setup();
    const announcer = TestBed.inject(OporAnnouncer);
    await wait(150);
    expect(announcer.text).toBe('');
    const second = fixture.debugElement.queryAll((d) => d.nativeElement?.tagName === 'LI')[1].injector.get(OporStepListItemPrimitive);
    second.useTitle(() => 'Credentials');
    host.statuses.set(['done', 'error', 'pending']);
    await fixture.whenStable();
    await wait(150);
    expect(announcer.text).toBe('Credentials: failed');
    host.live.set(false);
    host.statuses.set(['done', 'done', 'pending']);
    await fixture.whenStable();
    await wait(150);
    expect(announcer.text).toBe('Credentials: failed');
  });

  it('speaks Spanish with OporI18n', async () => {
    TestBed.inject(OporI18n).locale.set('es');
    const { items } = await setup();
    expect(items.map((i) => i.querySelector('.hidden')?.textContent)).toEqual([', completado', ', en curso', ', pendiente']);
  });

  it('warns in development about a list without a name', async () => {
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => undefined);
    @Component({ imports: [OporStepListPrimitive, OporStepListItemPrimitive], template: `<ol oporStepListPrimitive><li oporStepListItemPrimitive>A</li></ol>` })
    class Bad {}
    const fixture = TestBed.createComponent(Bad);
    await fixture.whenStable();
    expect(warn.mock.calls.map((c) => String(c[0])).filter((m) => m.includes('needs a name'))).toHaveLength(1);
    warn.mockRestore();
  });

  it('has no axe violations', async () => {
    const { fixture, host, el } = await setup();
    await expect(el).toHaveNoAxeViolations();
    host.statuses.set(['error', 'skipped', 'locked']);
    await fixture.whenStable();
    await expect(el).toHaveNoAxeViolations();
  });
});
