import { Directionality } from '@angular/cdk/bidi';
import { Component, type TemplateRef, inject, signal, viewChild } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { OporSidePanelPrimitive, type OporSidePanelSide } from './side-panel';

@Component({
  selector: 'opor-test-panel',
  hostDirectives: [{ directive: OporSidePanelPrimitive, inputs: ['isOpen', 'title', 'side', 'isInline'], outputs: ['isOpenChange'] }],
  template: `<ng-template #tpl><h2 [id]="p.titleId" data-opor-dialog-title tabindex="-1">{{ p.title() }}</h2></ng-template>`,
})
class TestPanel {
  readonly p = inject(OporSidePanelPrimitive);
  private readonly tpl = viewChild<TemplateRef<unknown>>('tpl');
  constructor() {
    this.p.render({ template: () => this.tpl(), config: () => ({}) });
  }
}

@Component({
  imports: [TestPanel],
  template: `<opor-test-panel #t title="Details" [side]="side()" [isInline]="inline()" [isOpen]="open()" />`,
})
class Host {
  readonly open = signal(false);
  readonly inline = signal(false);
  readonly side = signal<OporSidePanelSide>('end');
  readonly panel = viewChild.required(TestPanel);
}

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function setup(rtl = false) {
  if (rtl) TestBed.overrideProvider(Directionality, { useValue: { value: 'rtl', change: { subscribe: () => ({ unsubscribe: () => undefined }) } } });
  const fixture = TestBed.createComponent(Host);
  document.body.appendChild(fixture.nativeElement);
  await fixture.whenStable();
  const settle = async () => {
    await fixture.whenStable();
    await wait(0);
    await fixture.whenStable();
  };
  return { fixture, host: fixture.componentInstance, settle };
}

describe('OporSidePanelPrimitive', () => {
  afterEach(() => (document.body.innerHTML = ''));

  it('opens as a modal dialog named by its title; the end side is on the right', async () => {
    const { host, settle, fixture } = await setup();
    host.open.set(true);
    await settle();
    const d = document.querySelector('[role="dialog"]') as HTMLElement;
    expect(d.getAttribute('aria-modal')).toBe('true');
    expect(d.querySelector(`#${d.getAttribute('aria-labelledby')}`)?.textContent).toBe('Details');
    expect(host.panel().p.isOnLeft()).toBe(false);
    host.side.set('start');
    await fixture.whenStable();
    expect(host.panel().p.isOnLeft()).toBe(true);
  });

  it('in a right-to-left page the end side is the left', async () => {
    const { host } = await setup(true);
    expect(host.panel().p.isOnLeft()).toBe(true);
  });

  it('inline: never opens a dialog', async () => {
    const { host, settle } = await setup();
    host.inline.set(true);
    host.open.set(true);
    await settle();
    expect(document.querySelector('[role="dialog"]')).toBeNull();
  });
});
