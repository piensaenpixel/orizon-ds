import {
  Directive,
  ElementRef,
  type TemplateRef,
  afterNextRender,
  booleanAttribute,
  computed,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import {
  OPOR_OVERLAY_MESSAGES,
  type OporAlign,
  type OporSide,
  type OporTriggerTarget,
  oporAnchored,
  oporDevWarn,
  oporFocusables,
  oporId,
  oporTabOut,
  oporTrigger,
  oporTwoWay,
} from '@opor/primitives/core';
import { OporI18n } from '@opor/primitives/i18n';

/** The part of a popover that holds its title and close button: focus on open skips it. */
const HEAD = '[data-opor-popover-head]';

/**
 * Headless Popover: a small non-modal dialog anchored to its trigger (a schedule picker, an explanation with a link),
 * rendered in a CDK overlay from the template the UI component gives with `useTemplate`. Render the dialog with
 * `[oporPopoverPanelPrimitive]`. No styles: `OporPopover` (`opor-popover`) draws it.
 *
 * - Open state: `[(isOpen)]`. Escape, a click outside, Tab out and the close button emit `isOpenChange(false)`;
 *   binding the input never emits. `shown` is the state on screen; `target` is what a trigger points at.
 * - Where: next to the button registered by `[oporPopoverTriggerPrimitive]`, else `anchor`, else the element just
 *   before the host. `side` (bottom) and `align` (start), as Tooltip; it flips when there is no room.
 * - Focus moves in on open: to `[autofocus]` / `[data-autofocus]`, else the first control outside its head (the close
 *   button is not the first stop), else the dialog. Escape gives it back to the trigger; Tab out moves on from the
 *   trigger, Shift+Tab out goes back to it.
 * - Name: `title` (the heading names it: render it with `titleId`), else `label` (aria-label), else `labelledBy`.
 * - Inside an open `aria-modal` dialog the popover is added to the dialog's `aria-owns` while it is open.
 */
@Directive({
  selector: '[oporPopoverPrimitive]',
  exportAs: 'oporPopoverPrimitive',
  host: {
    // The title names the dialog, not this host: never a native tooltip on it
    '[attr.title]': 'null',
  },
})
export class OporPopoverPrimitive {
  readonly isOpen = input(false, { transform: booleanAttribute });
  readonly isOpenChange = output<boolean>();
  /** The heading of the popover; it names the dialog. */
  readonly title = input<string | null | undefined>(undefined);
  /** Names the dialog (aria-label) when it has no title. */
  readonly label = input<string | null | undefined>(undefined);
  /** The ids of the elements that name the dialog, when it has neither title nor label. */
  readonly labelledBy = input<string | null | undefined>(undefined);
  /** A close button in its head (default true). */
  readonly hasClose = input(true, { transform: booleanAttribute });
  readonly side = input<OporSide>('bottom');
  readonly align = input<OporAlign>('start');
  /** The element it opens from when no trigger names it. Default: the element just before the popover. */
  readonly anchor = input<HTMLElement | null | undefined>(undefined);

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly i18n = inject(OporI18n);
  private readonly open = oporTwoWay(this.isOpen, this.isOpenChange);
  /** Whether it is open, on screen. */
  readonly isShown = this.open.value;
  readonly panelId = oporId('opor-popover');
  /** The id of the heading (render the title with it). */
  readonly titleId = `${this.panelId}-title`;
  /** The overlay strings in the current language (close). */
  readonly messages = computed(() => this.i18n.messages()[OPOR_OVERLAY_MESSAGES]);
  /** `lang` for its strings, only when it differs from the document's. */
  readonly langAttribute = this.i18n.langAttribute;
  private readonly template = signal<(() => TemplateRef<unknown> | undefined) | null>(null);

  private readonly anchored = oporAnchored({
    open: this.isShown,
    side: () => this.side(),
    align: () => this.align(),
    offset: 6,
    ownInModal: true,
    outside: () => this.close(false),
    template: () => this.template()?.() as TemplateRef<unknown>,
    origin: () => (this.template()?.() ? this.trigger() || this.anchor() || (this.host.previousElementSibling as HTMLElement | null) || this.host.parentElement : null),
    initialFocus: (el) => el.querySelector<HTMLElement>('[autofocus], [data-autofocus]') || oporFocusables(el).find((c) => !c.closest(HEAD)),
    opened: () => {
      if (!this.panelLabelledBy() && !this.panelLabel()) oporDevWarn('A Popover needs a name: give it a title, a label or labelledBy.', this.host);
    },
  });
  /** The layer (attached, leaving, element). */
  readonly layer = this.anchored.layer;
  /** The button registered by the trigger directive. */
  readonly trigger = this.anchored.trigger;

  /** The dialog's aria-labelledby: the title, else `labelledBy`. */
  readonly panelLabelledBy = computed(() => (this.title()?.trim() ? this.titleId : this.label()?.trim() ? null : this.labelledBy() || null));
  /** The dialog's aria-label, when it has no title. */
  readonly panelLabel = computed(() => (this.title()?.trim() ? null : this.label()?.trim() || null));

  /** What a trigger points at (`[oporPopoverTriggerPrimitive]="popover.target"`). */
  readonly target: OporTriggerTarget = {
    isShown: this.isShown,
    panelId: this.panelId,
    trigger: this.trigger,
    show: () => this.show(),
    close: (restoreFocus?: boolean) => this.close(restoreFocus),
  };

  /** The UI component's dialog template. Internal. */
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
    this.open.set(false);
    if (restoreFocus) this.anchored.giveBack(true);
  }

  /** Keys inside the dialog. Internal (the panel binds it). */
  onKeydown(event: KeyboardEvent): void {
    const el = this.layer.element();
    if (!el || event.defaultPrevented) return;
    if (event.key === 'Tab') {
      if (oporTabOut(event, el, this.anchored.returnTarget())) this.close(false);
      return;
    }
    if (event.key !== 'Escape') return;
    event.preventDefault();
    event.stopPropagation();
    this.close(true);
  }

  /** Focus left the dialog for the page (not for its trigger, nor for a layer opened from inside it). Internal. */
  onFocusout(event: FocusEvent): void {
    const to = event.relatedTarget as Element | null;
    const el = this.layer.element();
    if (!to || el?.contains(to) || this.trigger()?.contains(to) || (el && openedFrom(el, to))) return;
    this.close(false);
  }
}

/** Focus went into a layer (a Select's list, a Menu) whose trigger sits inside `el`: it was opened from inside. */
function openedFrom(el: Element, to: Element): boolean {
  const pane = to.closest('.cdk-overlay-pane');
  if (!pane) return false;
  const ids = [pane, ...pane.querySelectorAll('[id]')].map((n) => n.id).filter(Boolean);
  return ids.some((id) => {
    const q = id.replace(/"/g, '\\"');
    return el.querySelector(`[aria-controls~="${q}"], [aria-owns~="${q}"]`);
  });
}

/**
 * The dialog of a Popover, inside its template: `<div oporPopoverPanelPrimitive>`. Role, id and name come from the
 * popover; it handles Escape and Tab; while it plays its exit it is inert. Mark its head (title and close button)
 * with `data-opor-popover-head`.
 */
@Directive({
  selector: '[oporPopoverPanelPrimitive]',
  exportAs: 'oporPopoverPanelPrimitive',
  host: {
    role: 'dialog',
    tabindex: '-1',
    '[attr.id]': 'popover.panelId',
    '[attr.aria-labelledby]': 'popover.panelLabelledBy()',
    '[attr.aria-label]': 'popover.panelLabel()',
    '[attr.data-opor-leaving]': 'popover.layer.leaving() ? "" : null',
    '[attr.inert]': 'popover.layer.leaving() ? "" : null',
    '(keydown)': 'popover.onKeydown($event)',
    '(focusout)': 'popover.onFocusout($event)',
  },
})
export class OporPopoverPanelPrimitive {
  protected readonly popover = inject(OporPopoverPrimitive);
}

/**
 * The button that opens a Popover (`<button [oporPopoverTriggerPrimitive]="popover.target">`): aria-haspopup="dialog",
 * aria-expanded and, while open, aria-controls. A click toggles it; ArrowDown and ArrowUp open it.
 */
@Directive({
  selector: '[oporPopoverTriggerPrimitive]',
  exportAs: 'oporPopoverTriggerPrimitive',
  host: {
    'aria-haspopup': 'dialog',
    'data-opor-popover-trigger': '',
    '[attr.aria-expanded]': 'oporPopoverTriggerPrimitive().isShown()',
    '[attr.aria-controls]': 'oporPopoverTriggerPrimitive().isShown() ? oporPopoverTriggerPrimitive().panelId : null',
    '(click)': 'behaviour.toggle()',
    '(keydown)': 'behaviour.keydown($event)',
  },
})
export class OporPopoverTriggerPrimitive {
  /** The popover it opens: the `opor-popover`, or the primitive's `target`. */
  readonly oporPopoverTriggerPrimitive = input.required<OporTriggerTarget>();
  protected readonly behaviour = oporTrigger(this.oporPopoverTriggerPrimitive);
}

/**
 * Headless Toggletip: an Info button that opens a short explanation in a Popover. `label` (required) names the button
 * and the popover; `[(isOpen)]` is its open state. A click on its button does not reach a clickable row around it.
 */
@Directive({
  selector: '[oporToggletipPrimitive]',
  exportAs: 'oporToggletipPrimitive',
})
export class OporToggletipPrimitive {
  /** What it explains ("About Preview"): the name of the button and of the popover. */
  readonly label = input.required<string>();
  readonly isOpen = input(false, { transform: booleanAttribute });
  readonly isOpenChange = output<boolean>();
  private readonly open = oporTwoWay(this.isOpen, this.isOpenChange);
  /** Whether it is open, on screen. */
  readonly isShown = this.open.value;

  constructor() {
    const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    afterNextRender(() => {
      if (!this.label()?.trim()) oporDevWarn('A Toggletip needs a label: it names its button and its popover.', host);
    });
  }

  /** The open state changed, as the person did it (the popover's isOpenChange). Internal. */
  setOpen(open: boolean): void {
    this.open.set(open);
  }
}
