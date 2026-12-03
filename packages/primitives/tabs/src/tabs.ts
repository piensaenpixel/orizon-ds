import { Directionality } from '@angular/cdk/bidi';
import {
  DestroyRef,
  Directive,
  ElementRef,
  afterNextRender,
  booleanAttribute,
  computed,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import {
  oporDevWarn,
  oporFocusables,
  oporId,
  oporInDocumentOrder,
  oporReplaceFocus,
  oporRovingFocus,
  oporTwoWay,
} from '@opor/primitives/core';

/** Something that holds a tab list: the primitive itself, or a component built on it (`opor-tabs`). */
export interface OporTabsSource {
  readonly tabsPrimitive: OporTabsPrimitive;
}

/**
 * Headless tabs: a list of tabs that switch between the views of a page (APG tabs, automatic activation). No template,
 * no styles.
 *
 * - `role="tablist"`, named by `label` (aria-label) or `labelledBy` (ids); it warns in development without a name.
 * - `[(value)]`: the value of the selected tab. Only the person emits `valueChange`; binding the input never does.
 * - One Tab stop: the selected tab, else the first enabled one. The left and right arrows (following the reading
 *   direction), Home and End move focus and select the tab they land on. A disabled tab stays reachable (it is
 *   announced as unavailable) but is never selected.
 * - Tabs (`oporTabPrimitive`) and panels (`oporTabPanelPrimitive`) register themselves, so each tab points at its panel
 *   (`aria-controls`) and each panel is named by its tab (`aria-labelledby`).
 *
 * ```html
 * <div oporTabsPrimitive #tabs="oporTabsPrimitive" label="Database views" [(value)]="view">
 *   <button oporTabPrimitive value="findings">Findings</button>
 * </div>
 * <div oporTabPanelPrimitive [tabs]="tabs">…</div>
 * ```
 */
@Directive({
  selector: '[oporTabsPrimitive]',
  exportAs: 'oporTabsPrimitive',
  host: {
    role: 'tablist',
    '[attr.aria-label]': 'label() || null',
    '[attr.aria-labelledby]': 'labelledBy() || null',
    '(keydown)': 'onKeydown($event)',
  },
})
export class OporTabsPrimitive implements OporTabsSource {
  /** The value of the selected tab. Two-way: `[(value)]`. */
  readonly value = input<string | null | undefined>(undefined);
  /** Only the person (a click, an arrow key) emits it. */
  readonly valueChange = output<string>();
  /** Names the list when nothing labels it by id. */
  readonly label = input<string | null | undefined>(undefined);
  /** The ids of the elements that name the list (a visible title). */
  readonly labelledBy = input<string | null | undefined>(undefined);

  private readonly selected = oporTwoWay<string | null | undefined>(this.value, this.valueChange);
  /** The value of the selected tab on screen. */
  readonly chosen = this.selected.value;

  private readonly dir = inject(Directionality, { optional: true });
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly tabList = signal<readonly OporTabPrimitive[]>([]);
  private readonly panelList = signal<readonly OporTabPanelPrimitive[]>([]);

  /** The tabs, in document order. */
  readonly tabs = computed(() => oporInDocumentOrder(this.tabList()));
  /** The tab that takes the Tab stop: the selected one if enabled, else the first enabled one. */
  readonly tabStop = computed<OporTabPrimitive | null>(() => {
    const enabled = this.tabs().filter((t) => !t.disabled());
    return enabled.find((t) => t.value() === this.chosen()) ?? enabled[0] ?? null;
  });

  readonly tabsPrimitive = this;

  constructor() {
    afterNextRender(() => {
      if (!this.label() && !this.labelledBy() && !this.host.getAttribute('aria-labelledby') && !this.host.getAttribute('aria-label')) {
        oporDevWarn('Tabs (role="tablist") need a name: give them label or labelledBy.', this.host);
      }
    });
  }

  /** Selects a tab by its value, as the person did. Emits only on a change. */
  select(value: string): void {
    const tab = this.tabFor(value);
    if (tab?.disabled()) return;
    this.selected.set(value);
  }

  /** Whether `value` is the selected tab. */
  isChosen(value: string | undefined): boolean {
    return value !== undefined && value === this.chosen();
  }

  /** The tab with this value. */
  tabFor(value: string | null | undefined): OporTabPrimitive | undefined {
    return value == null ? undefined : this.tabs().find((t) => t.value() === value);
  }

  /** The panel that shows this value: its own panel, else (for the selected value) a panel that follows the selection. */
  panelFor(value: string | null | undefined): OporTabPanelPrimitive | undefined {
    if (value == null) return undefined;
    const panels = this.panelList();
    return panels.find((p) => p.value() === value) ?? (this.isChosen(value) ? panels.find((p) => p.value() === undefined) : undefined);
  }

  /** @internal */
  registerTab(tab: OporTabPrimitive): void {
    this.tabList.update((list) => [...list, tab]);
  }

  /** @internal */
  unregisterTab(tab: OporTabPrimitive): void {
    this.tabList.update((list) => list.filter((t) => t !== tab));
  }

  /** @internal */
  registerPanel(panel: OporTabPanelPrimitive): void {
    this.panelList.update((list) => [...list, panel]);
  }

  /** @internal */
  unregisterPanel(panel: OporTabPanelPrimitive): void {
    this.panelList.update((list) => list.filter((p) => p !== panel));
  }

  protected onKeydown(event: KeyboardEvent): void {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const tabs = this.tabs();
    if (!oporRovingFocus(event, tabs.map((t) => t.element), { orientation: 'horizontal', rtl: this.dir?.value === 'rtl' })) return;
    const focused = tabs.find((t) => t.element === this.host.ownerDocument.activeElement);
    const value = focused?.value();
    if (focused && value !== undefined && !focused.disabled()) this.select(value);
  }
}

/**
 * One tab of an `oporTabsPrimitive`, on a native `<button>`: `role="tab"` with a `value`, `aria-selected`, and the
 * list's roving Tab stop. A click selects it.
 *
 * `disabled` sets `aria-disabled` (not the native attribute): the arrows still reach it and screen readers announce
 * it, but it is never selected. `type="button"`, so it never submits a form. `data-selected` and `data-disabled` carry
 * the state for styles and test harnesses.
 */
@Directive({
  selector: 'button[oporTabPrimitive]',
  exportAs: 'oporTabPrimitive',
  host: {
    type: 'button',
    role: 'tab',
    '[id]': 'id',
    '[attr.aria-selected]': 'isSelected()',
    '[attr.aria-controls]': 'controls()',
    '[attr.aria-disabled]': 'disabled() ? "true" : null',
    '[attr.tabindex]': 'tabs?.tabStop() === this ? 0 : -1',
    '[attr.data-selected]': 'isSelected() ? "" : null',
    '[attr.data-disabled]': 'disabled() ? "" : null',
    '(click)': 'onClick()',
  },
})
export class OporTabPrimitive {
  /** What `[(value)]` of the list becomes when this tab is selected. */
  readonly value = input<string | undefined>(undefined);
  /** Not available: reachable with the arrows, never selected. */
  readonly disabled = input(false, { transform: booleanAttribute });

  /** The list it belongs to. */
  readonly tabs = inject(OporTabsPrimitive, { optional: true });
  /** @internal */
  readonly element = inject<ElementRef<HTMLButtonElement>>(ElementRef).nativeElement;
  readonly id = oporId('opor-tab');

  readonly isSelected = computed(() => !!this.tabs?.isChosen(this.value()));
  /** The id of the panel it shows, while that panel is in the page. */
  protected readonly controls = computed(() => this.tabs?.panelFor(this.value())?.id ?? null);

  constructor() {
    const tabs = this.tabs;
    if (tabs) {
      tabs.registerTab(this);
      inject(DestroyRef).onDestroy(() => tabs.unregisterTab(this));
    }
    afterNextRender(() => {
      if (!tabs) oporDevWarn('A tab (oporTabPrimitive) must be inside an oporTabsPrimitive.', this.element);
      else if (this.value() === undefined) oporDevWarn('A tab needs a value.', this.element);
    });
  }

  protected onClick(): void {
    const value = this.value();
    if (this.tabs && value !== undefined) this.tabs.select(value);
  }
}

/**
 * The content of a tab: `role="tabpanel"`, named by its tab (`aria-labelledby`).
 *
 * - `tabs`: the list it belongs to (a template reference to `oporTabsPrimitive` or `opor-tabs`).
 * - Without `value` it follows the selection: one panel whose content you switch yourself (`@switch`). When the
 *   content changes while focus was inside, focus moves to the new content instead of falling to the page.
 * - With `value` it is that tab's panel, `hidden` while another tab is selected (its content stays in the page).
 * - It is a Tab stop of its own only while nothing inside can take focus (APG): with a link or a field inside, Tab
 *   goes from the tab straight to that control.
 */
@Directive({
  selector: '[oporTabPanelPrimitive]',
  exportAs: 'oporTabPanelPrimitive',
  host: {
    role: 'tabpanel',
    '[id]': 'id',
    '[attr.aria-labelledby]': 'labelledBy()',
    '[attr.tabindex]': 'isStop() ? 0 : null',
    '[attr.hidden]': 'isShown() ? null : ""',
  },
})
export class OporTabPanelPrimitive {
  /** The tab list it belongs to. */
  readonly tabs = input.required<OporTabsSource>();
  /** The tab it belongs to. Default: whichever tab is selected. */
  readonly value = input<string | undefined>(undefined);

  readonly id = oporId('opor-tab-panel');
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly list = computed(() => this.tabs().tabsPrimitive);
  /** The value it shows now. */
  readonly shownValue = computed(() => this.value() ?? this.list().chosen() ?? undefined);
  /** Shown: it follows the selection, or its tab is selected. */
  readonly isShown = computed(() => this.value() === undefined || this.list().isChosen(this.value()));
  protected readonly labelledBy = computed(() => this.list().tabFor(this.shownValue())?.id ?? null);
  private readonly hasFocusable = signal(false);
  protected readonly isStop = computed(() => this.isShown() && !this.hasFocusable());

  constructor() {
    let registered: OporTabsPrimitive | null = null;
    let observer: MutationObserver | null = null;
    const check = () => this.hasFocusable.set(oporFocusables(this.host).length > 0);
    afterNextRender(() => {
      registered = this.list();
      registered.registerPanel(this);
      check();
      if (typeof MutationObserver === 'undefined') return;
      observer = new MutationObserver(check);
      observer.observe(this.host, { childList: true, subtree: true, attributes: true, attributeFilter: ['disabled', 'tabindex', 'hidden', 'inert'] });
    });
    inject(DestroyRef).onDestroy(() => {
      registered?.unregisterPanel(this);
      observer?.disconnect();
    });
    oporReplaceFocus(
      () => this.shownValue(),
      () => this.host,
    );
  }
}
