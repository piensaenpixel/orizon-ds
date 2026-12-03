import { Component, type TemplateRef, inject, signal, viewChild } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { OPOR_SECTION_LEVEL } from '@opor/primitives/core';
import { OporModalNavPrimitive, OporModalPrimitive } from './modal';

@Component({ selector: 'opor-test-level', template: `{{ ctx?.level() }}` })
class Level {
  readonly ctx = inject(OPOR_SECTION_LEVEL, { optional: true });
}

@Component({
  selector: 'opor-test-modal',
  hostDirectives: [{ directive: OporModalPrimitive, inputs: ['isOpen', 'title', 'description', 'label', 'hasClose'], outputs: ['isOpenChange'] }],
  template: `
    <ng-template #tpl>
      <div class="surface">
        @if (m.hasTitle()) {
          <h2 [id]="m.titleId" tabindex="-1" data-opor-dialog-title>{{ m.title() }}</h2>
        }
        @if (m.hasDescription()) {
          <p [id]="m.descriptionId">{{ m.description() }}</p>
        }
        @if (m.hasClose()) {
          <button type="button" class="x" [attr.aria-label]="m.closeName()" (click)="m.close()">x</button>
        }
        <ng-content />
      </div>
    </ng-template>
  `,
})
class TestModal {
  readonly m = inject(OporModalPrimitive);
  private readonly tpl = viewChild<TemplateRef<unknown>>('tpl');
  constructor() {
    this.m.render({ template: () => this.tpl(), config: () => ({}) });
  }
}

@Component({
  imports: [TestModal, OporModalNavPrimitive, Level],
  template: `
    <button type="button" class="opener">Open</button>
    <opor-test-modal [title]="title()" [label]="label()" description="Pick a name." [isOpen]="open()" (isOpenChange)="changes.push($event)">
      @if (withNav()) {
        <div oporModalNavPrimitive #n="oporModalNavPrimitive" section="profile" [heading]="heading()">
          <span class="nav-name">{{ n.navName() }}</span>
        </div>
      }
      <opor-test-level />
    </opor-test-modal>
  `,
})
class Host {
  readonly open = signal(false);
  readonly title = signal<string | null>('Rename');
  readonly label = signal<string | null>(null);
  readonly withNav = signal(false);
  readonly heading = signal<string | null>(null);
  readonly changes: boolean[] = [];
}

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function setup() {
  const fixture = TestBed.createComponent(Host);
  document.body.appendChild(fixture.nativeElement);
  await fixture.whenStable();
  const settle = async () => {
    await fixture.whenStable();
    await wait(0);
    await fixture.whenStable();
  };
  const dialog = () => document.querySelector<HTMLElement>('[role="dialog"]');
  return { fixture, host: fixture.componentInstance, settle, dialog };
}

describe('OporModalPrimitive', () => {
  afterEach(() => (document.body.innerHTML = ''));

  it('opens when isOpen is bound, without emitting; named by its title, described by its description', async () => {
    const { host, settle, dialog } = await setup();
    host.open.set(true);
    await settle();
    const d = dialog() as HTMLElement;
    expect(d.getAttribute('aria-modal')).toBe('true');
    expect(d.querySelector(`#${d.getAttribute('aria-labelledby')}`)?.textContent).toBe('Rename');
    expect(d.querySelector(`#${d.getAttribute('aria-describedby')}`)?.textContent).toBe('Pick a name.');
    expect(document.activeElement?.tagName).toBe('H2');
    expect(host.changes).toEqual([]);
  });

  it('the close button closes it as the person did: isOpenChange(false), focus back to the opener', async () => {
    const { host, settle, dialog } = await setup();
    const opener = document.querySelector('.opener') as HTMLElement;
    opener.focus();
    host.open.set(true);
    await settle();
    (dialog()?.querySelector('.x') as HTMLElement).click();
    await settle();
    await wait(200);
    expect(host.changes).toEqual([false]);
    expect(dialog()).toBeNull();
    expect(document.activeElement).toBe(opener);
  });

  it('without a title, label names it; the name follows while open', async () => {
    const { host, settle, dialog } = await setup();
    host.title.set(null);
    host.label.set('Confirm');
    host.open.set(true);
    await settle();
    expect(dialog()?.getAttribute('aria-label')).toBe('Confirm');
    expect(dialog()?.hasAttribute('aria-labelledby')).toBe(false);
    host.label.set('Confirm delete');
    await settle();
    expect(dialog()?.getAttribute('aria-label')).toBe('Confirm delete');
  });

  it('gives the sections inside level 3, or 4 under a settings section heading; names the nav', async () => {
    const { host, settle, dialog } = await setup();
    host.open.set(true);
    await settle();
    expect(dialog()?.querySelector('opor-test-level')?.textContent).toBe('3');
    host.withNav.set(true);
    await settle();
    expect(dialog()?.querySelector('.nav-name')?.textContent).toBe('Rename sections');
    expect(dialog()?.querySelector('opor-test-level')?.textContent).toBe('3');
    host.heading.set('Profile');
    await settle();
    expect(dialog()?.querySelector('opor-test-level')?.textContent).toBe('4');
  });

  it('has no axe violations while open', async () => {
    const { host, settle, dialog } = await setup();
    host.open.set(true);
    await settle();
    await expect(dialog() as HTMLElement).toHaveNoAxeViolations();
  });
});
