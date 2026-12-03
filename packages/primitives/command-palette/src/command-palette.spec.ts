import { Component, type TemplateRef, inject, signal, viewChild } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { OporI18n } from '@opor/primitives/i18n';
import { OporCommandPalettePrimitive, type OporCommandGroup, type OporCommandItem } from './command-palette';

@Component({
  selector: 'opor-test-palette',
  hostDirectives: [{ directive: OporCommandPalettePrimitive, inputs: ['isOpen', 'label', 'groups', 'query', 'placeholder'], outputs: ['isOpenChange', 'queryChange', 'itemSelect'] }],
  template: `
    <ng-template #tpl>
      <input data-autofocus role="combobox" [attr.aria-label]="p.name()" [attr.aria-controls]="p.listId" [attr.aria-activedescendant]="p.activeId()" aria-expanded="true" [value]="p.currentQuery()" (input)="p.setQuery($any($event.target).value)" (keydown)="p.keydown($event)" />
      <div role="listbox" [id]="p.listId" [attr.aria-label]="p.name()">
        @for (it of p.items(); track it.id; let i = $index) {
          <!-- eslint-disable-next-line @angular-eslint/template/click-events-have-key-events, @angular-eslint/template/interactive-supports-focus -->
          <div role="option" [id]="p.optionId(i)" [attr.aria-selected]="i === p.active()" (click)="p.pick(it)">{{ it.label }}</div>
        }
      </div>
    </ng-template>
  `,
})
class TestPalette {
  readonly p = inject(OporCommandPalettePrimitive);
  private readonly tpl = viewChild<TemplateRef<unknown>>('tpl');
  constructor() {
    this.p.render({ template: () => this.tpl(), config: () => ({}) });
  }
}

const GROUPS: OporCommandGroup[] = [
  { title: 'A', items: [{ id: 'a1', label: 'First', isDisabled: true }, { id: 'a2', label: 'Second' }] },
  { title: 'Empty', items: [] },
  { title: 'B', items: [{ id: 'b1', label: 'Third' }] },
];

@Component({
  imports: [TestPalette],
  template: `<opor-test-palette [isOpen]="open()" [groups]="groups" [label]="label()" (isOpenChange)="changes.push($event)" (queryChange)="queries.push($event)" (itemSelect)="picked.push($event)" />`,
})
class Host {
  readonly open = signal(false);
  readonly label = signal<string | null>(null);
  readonly groups = GROUPS;
  readonly changes: boolean[] = [];
  readonly queries: string[] = [];
  readonly picked: OporCommandItem[] = [];
  readonly palette = viewChild.required(TestPalette);
}

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
const key = (el: Element, k: string) => el.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true }));

async function setup() {
  const fixture = TestBed.createComponent(Host);
  document.body.appendChild(fixture.nativeElement);
  await fixture.whenStable();
  const settle = async () => {
    await fixture.whenStable();
    await wait(0);
    await fixture.whenStable();
  };
  const host = fixture.componentInstance;
  host.open.set(true);
  await settle();
  return { fixture, host, settle, p: host.palette().p, input: () => document.querySelector('input') as HTMLInputElement };
}

describe('OporCommandPalettePrimitive', () => {
  afterEach(() => (document.body.innerHTML = ''));

  it('a dialog named by label, else "Search" in the language of OporI18n; groups with no items are left out', async () => {
    const { p, host, settle } = await setup();
    expect(document.querySelector('[role="dialog"]')?.getAttribute('aria-label')).toBe('Search');
    expect(p.visibleGroups().map((g) => g.title)).toEqual(['A', 'B']);
    TestBed.inject(OporI18n).locale.set('es');
    await settle();
    expect(document.querySelector('[role="dialog"]')?.getAttribute('aria-label')).toBe('Buscar');
    expect(p.placeholderText()).toBe('Buscar…');
    host.label.set('Go to');
    await settle();
    expect(document.querySelector('[role="dialog"]')?.getAttribute('aria-label')).toBe('Go to');
  });

  it('starts on the first enabled result; the arrows skip disabled ones; Enter picks and closes', async () => {
    const { p, host, input, settle } = await setup();
    expect(p.active()).toBe(1);
    key(input(), 'ArrowUp');
    expect(p.active()).toBe(1);
    key(input(), 'ArrowDown');
    expect(p.active()).toBe(2);
    await settle();
    expect(input().getAttribute('aria-activedescendant')).toBe(p.optionId(2));
    key(input(), 'Enter');
    await settle();
    expect(host.picked.map((i) => i.id)).toEqual(['b1']);
    expect(host.changes).toEqual([false]);
  });

  it('typing emits queryChange; a disabled result cannot be picked', async () => {
    const { p, host, input } = await setup();
    input().value = 'th';
    input().dispatchEvent(new Event('input'));
    expect(host.queries).toEqual(['th']);
    expect(p.currentQuery()).toBe('th');
    p.pick(GROUPS[0].items[0]);
    expect(host.picked).toEqual([]);
  });

  it('has no axe violations while open', async () => {
    await setup();
    await expect(document.querySelector('[role="dialog"]') as HTMLElement).toHaveNoAxeViolations();
  });
});
