import { Directionality } from '@angular/cdk/bidi';
import {
  Directive,
  ElementRef,
  type TemplateRef,
  afterNextRender,
  booleanAttribute,
  computed,
  effect,
  inject,
  input,
  numberAttribute,
  output,
  signal,
  untracked,
} from '@angular/core';
import {
  type OporAlign,
  type OporSide,
  type OporTriggerTarget,
  OporTypeahead,
  oporAnchored,
  oporBlockWhileInactive,
  oporDevWarn,
  oporFocus,
  oporId,
  oporOptionalBoolean,
  oporRovingFocus,
  oporTabOut,
  oporTrigger,
  oporTwoWay,
} from '@opor/primitives/core';

const ITEM = '[role^="menuitem"]';

/** What a menu trigger needs from the menu it opens: the trigger target, and the last item for ArrowUp. */
export interface OporMenuTarget extends OporTriggerTarget {
  /** Focuses the last item (ArrowUp on the trigger opens the menu there). */
  focusLast(): void;
}

/** `vertical`: the up and down arrows move. `both`: left and right move too (a row of items). */
export type OporMenuOrientation = 'vertical' | 'both';
/** How a checked item is announced: one of several (`radio`) or on and off on its own (`checkbox`). */
export type OporMenuItemSelection = 'radio' | 'checkbox';

/**
 * Headless Menu (W3C APG menu button): a non-modal layer of actions anchored to its trigger, rendered in a CDK overlay
 * from the template the UI component gives with `useTemplate`. Render the panel with `[oporMenuPanelPrimitive]` and the
 * items with `[oporMenuItemPrimitive]`. No styles: `OporMenu` (`opor-menu`) draws it.
 *
 * - Open state: `[(isOpen)]`. Escape, Tab out, a click outside and a picked item emit `isOpenChange(false)`; binding
 *   the input never emits. `shown` is the state on screen. `target` is what a trigger points at.
 * - Where: next to the button registered by `[oporMenuTriggerPrimitive]`, else `anchor`, else the element just before
 *   the host; `at` (window pixels) opens it at a point. `side` (bottom) and `align` (start), as Tooltip; it flips when
 *   there is no room and follows its anchor on scroll.
 * - Keyboard: focus moves to the first item on open (ArrowUp on the trigger: the last one); the arrows move, wrapping
 *   (`orientation="both"`: left and right too); Home and End; letters jump (type-ahead); `columns` > 1 makes it a grid
 *   (the arrows move by cell and by row). Disabled items stay reachable. Escape closes and gives focus back to the
 *   trigger; Tab closes and moves on from the trigger.
 * - Name: `label` (aria-label) or `labelledBy`; by default the trigger names it.
 * - Inside an open `aria-modal` dialog the panel is added to the dialog's `aria-owns` while it is open.
 */
@Directive({
  selector: '[oporMenuPrimitive]',
  exportAs: 'oporMenuPrimitive',
})
export class OporMenuPrimitive {
  readonly isOpen = input(false, { transform: booleanAttribute });
  readonly isOpenChange = output<boolean>();
  readonly side = input<OporSide>('bottom');
  readonly align = input<OporAlign>('start');
  /** Opens at this point (window pixels) instead of next to its trigger: a quick add on a canvas. */
  readonly at = input<{ x: number; y: number } | null | undefined>(undefined);
  /** The element it opens from when no trigger names it. Default: the element just before the menu. */
  readonly anchor = input<HTMLElement | null | undefined>(undefined);
  readonly orientation = input<OporMenuOrientation>('vertical');
  /** More than 1: the items sit in a grid of that many columns and the arrows move in two dimensions. */
  readonly columns = input(1, { transform: numberAttribute });
  /** Close when an item is picked (default). */
  readonly hasCloseOnSelect = input(true, { transform: booleanAttribute });
  /** Names the menu (aria-label) when the trigger should not. */
  readonly label = input<string | null | undefined>(undefined);
  /** The ids of the elements that name the menu. */
  readonly labelledBy = input<string | null | undefined>(undefined);

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly dir = inject(Directionality, { optional: true });
  private readonly open = oporTwoWay(this.isOpen, this.isOpenChange);
  /** Whether it is open, on screen (the input until the person changes it). */
  readonly isShown = this.open.value;
  readonly panelId = oporId('opor-menu');
  private readonly template = signal<(() => TemplateRef<unknown> | undefined) | null>(null);
  private readonly typeahead = new OporTypeahead();

  private readonly anchored = oporAnchored({
    open: this.isShown,
    side: () => this.side(),
    align: () => this.align(),
    offset: 4,
    ownInModal: true,
    outside: () => this.close(false),
    template: () => this.template()?.() as TemplateRef<unknown>,
    origin: () => {
      if (!this.template()?.()) return null;
      return this.at() || this.trigger() || this.anchor() || (this.host.previousElementSibling as HTMLElement | null) || this.host.parentElement;
    },
    initialFocus: (el) => el.querySelector<HTMLElement>('[autofocus], [data-autofocus]') || el.querySelector<HTMLElement>(ITEM),
    opened: () => {
      if (!this.panelLabel() && !this.panelLabelledBy()) oporDevWarn('A Menu needs a name: open it from a trigger, or give it a label or labelledBy.', this.host);
    },
  });
  /** The layer (attached, leaving, element). */
  readonly layer = this.anchored.layer;
  /** The button registered by the trigger directive. */
  readonly trigger = this.anchored.trigger;

  /** The panel's aria-label. */
  readonly panelLabel = computed(() => this.label()?.trim() || null);
  /** The panel's aria-labelledby: `labelledBy`, else the trigger. */
  readonly panelLabelledBy = computed(() => (this.panelLabel() ? null : this.labelledBy() || this.trigger()?.id || null));

  /** What a trigger points at (`[oporMenuTriggerPrimitive]="menu.target"`). */
  readonly target: OporMenuTarget = {
    isShown: this.isShown,
    panelId: this.panelId,
    trigger: this.trigger,
    show: () => this.show(),
    close: (restoreFocus?: boolean) => this.close(restoreFocus),
    focusLast: () => this.focusLast(),
  };

  constructor() {
    // A new point while open: the menu moves there
    effect(() => {
      const at = this.at();
      untracked(() => {
        if (at && this.isShown() && this.layer.attached()) this.layer.move(at);
      });
    });
  }

  /** The UI component's panel template. Internal. */
  useTemplate(template: () => TemplateRef<unknown> | undefined): void {
    this.template.set(template);
  }

  /** Opens it as the person did (emits `isOpenChange`). */
  show(): void {
    this.open.set(true);
  }

  /** Closes it as the person did (emits `isOpenChange`); `restoreFocus` puts focus back on the trigger. */
  close(restoreFocus = true): void {
    if (!this.isShown()) return;
    this.typeahead.reset();
    this.open.set(false);
    if (restoreFocus) this.anchored.giveBack(true);
  }

  /** The items the arrows move between, in order (disabled items included: they stay focusable). */
  items(): HTMLElement[] {
    const el = this.layer.element();
    return el ? Array.from(el.querySelectorAll<HTMLElement>(ITEM)) : [];
  }

  /** Focuses the last item. */
  focusLast(): void {
    const items = this.items();
    oporFocus(items[items.length - 1]);
  }

  /** An item was picked: closes it unless `hasCloseOnSelect` is off. Internal (the item calls it). */
  picked(): void {
    if (this.hasCloseOnSelect()) this.close(true);
  }

  /** Keys inside the panel. Internal (the panel binds it). */
  onKeydown(event: KeyboardEvent): void {
    const el = this.layer.element();
    if (!el || event.defaultPrevented) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      this.close(true);
      return;
    }
    if (event.key === 'Tab') {
      // A menu is one Tab stop: Tab leaves it for the control after the trigger, Shift+Tab goes back to the trigger
      if (!oporTabOut(event, el, this.anchored.returnTarget())) event.preventDefault();
      this.close(false);
      return;
    }
    const columns = this.columns();
    oporRovingFocus(event, this.items(), {
      orientation: this.orientation(),
      columns: columns > 1 ? columns : undefined,
      rtl: this.dir?.value === 'rtl',
      typeahead: this.typeahead,
    });
  }

}

/**
 * The panel of a Menu, inside its template: `<div oporMenuPanelPrimitive>`. Role, id, name and orientation come from
 * the menu; it handles the keys; while it plays its exit it is inert.
 */
@Directive({
  selector: '[oporMenuPanelPrimitive]',
  exportAs: 'oporMenuPanelPrimitive',
  host: {
    role: 'menu',
    tabindex: '-1',
    '[attr.id]': 'menu.panelId',
    '[attr.aria-label]': 'menu.panelLabel()',
    '[attr.aria-labelledby]': 'menu.panelLabelledBy()',
    '[attr.aria-orientation]': 'menu.orientation() === "both" && menu.columns() <= 1 ? "horizontal" : null',
    '[attr.data-opor-leaving]': 'menu.layer.leaving() ? "" : null',
    '[attr.inert]': 'menu.layer.leaving() ? "" : null',
    '(keydown)': 'menu.onKeydown($event)',
  },
})
export class OporMenuPanelPrimitive {
  protected readonly menu = inject(OporMenuPrimitive);
}

/**
 * The button that opens a Menu (`<button [oporMenuTriggerPrimitive]="menu">`): aria-haspopup, aria-expanded and,
 * while open, aria-controls. A click toggles it; ArrowDown opens it on the first item and ArrowUp on the last. It
 * names the menu, so it gets an id when it has none.
 */
@Directive({
  selector: '[oporMenuTriggerPrimitive]',
  exportAs: 'oporMenuTriggerPrimitive',
  host: {
    'aria-haspopup': 'menu',
    'data-opor-menu-trigger': '',
    '[attr.aria-expanded]': 'oporMenuTriggerPrimitive().isShown()',
    '[attr.aria-controls]': 'oporMenuTriggerPrimitive().isShown() ? oporMenuTriggerPrimitive().panelId : null',
    '(click)': 'behaviour.toggle()',
    '(keydown)': 'behaviour.keydown($event)',
  },
})
export class OporMenuTriggerPrimitive {
  /** The menu it opens: the `opor-menu`, or the primitive's `target`. */
  readonly oporMenuTriggerPrimitive = input.required<OporMenuTarget>();
  protected readonly behaviour = oporTrigger(this.oporMenuTriggerPrimitive, (t) => (t as OporMenuTarget).focusLast());

  constructor() {
    const el = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    if (!el.id) el.id = oporId('opor-menu-trigger');
  }
}

/**
 * One item of a Menu, on a native `<button>`: `menuitem`, or `menuitemradio` / `menuitemcheckbox` with `aria-checked`
 * when `isChecked` is set. Inside a menu it is not a Tab stop (the menu moves focus); a disabled one stays focusable
 * (aria-disabled) and ignores clicks. Outside a menu it is a plain button (`aria-pressed` for a choice). A click picks
 * it: the menu closes unless `hasCloseOnSelect` is off.
 */
@Directive({
  selector: '[oporMenuItemPrimitive]',
  exportAs: 'oporMenuItemPrimitive',
  host: {
    type: 'button',
    '[attr.role]': 'inMenu ? role() : null',
    '[attr.tabindex]': 'inMenu ? -1 : null',
    '[attr.aria-checked]': 'inMenu && isChecked() !== undefined ? isChecked() : null',
    '[attr.aria-pressed]': '!inMenu && isChecked() !== undefined ? isChecked() : null',
    '[attr.aria-current]': 'isCurrent() ? "true" : null',
    '[attr.disabled]': 'disabled() && !inMenu ? "" : null',
    '[attr.aria-disabled]': 'disabled() && inMenu ? "true" : null',
    '[attr.data-disabled]': 'disabled() ? "" : null',
    '(click)': 'menu?.picked()',
  },
})
export class OporMenuItemPrimitive {
  /** Not set: an action. True or false: a choice, with a check. */
  readonly isChecked = input<boolean | undefined, unknown>(undefined, { transform: oporOptionalBoolean });
  /** A checked item is one of several (`radio`, default) or on and off on its own (`checkbox`). */
  readonly selection = input<OporMenuItemSelection>('radio');
  /** The item for where you are (aria-current). */
  readonly isCurrent = input(false, { transform: booleanAttribute });
  readonly disabled = input(false, { transform: booleanAttribute });

  protected readonly menu = inject(OporMenuPrimitive, { optional: true });
  /** Inside a Menu (else a plain button). */
  readonly inMenu = !!this.menu;
  protected readonly role = computed(() => (this.isChecked() === undefined ? 'menuitem' : this.selection() === 'checkbox' ? 'menuitemcheckbox' : 'menuitemradio'));

  constructor() {
    // Disabled inside a menu it stays focusable (aria-disabled): a click must not reach the page's handler
    oporBlockWhileInactive(inject<ElementRef<HTMLElement>>(ElementRef).nativeElement, () => this.disabled() && this.inMenu);
  }
}

/** A few items under a heading, read as a group named by it: `label` is required; render it with the `labelId`. */
@Directive({
  selector: '[oporMenuGroupPrimitive]',
  exportAs: 'oporMenuGroupPrimitive',
  host: {
    role: 'group',
    '[attr.aria-labelledby]': 'labelId',
  },
})
export class OporMenuGroupPrimitive {
  /** The heading of the group ("Charts"). */
  readonly label = input.required<string>();
  readonly labelId = oporId('opor-menu-group');

  constructor() {
    const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    afterNextRender(() => {
      if (!this.label()?.trim()) oporDevWarn('A MenuGroup needs a label (its heading).', host);
    });
  }
}
