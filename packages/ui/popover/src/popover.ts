import { ChangeDetectionStrategy, Component, Directive, type TemplateRef, ViewEncapsulation, inject, input, viewChild } from '@angular/core';
import { type OporAlign, type OporSide, type OporTriggerTarget, oporSectionLevel } from '@opor/primitives/core';
import { OporPopoverPanelPrimitive, OporPopoverPrimitive, OporPopoverTriggerPrimitive, OporToggletipPrimitive } from '@opor/primitives/popover';
import { OporIconButton } from '@opor/ui/icon-button';
import { OporIcon } from '@opor/ui/internal';

/** The width of a popover: `sm` 200px for a short note, `md` 280px (default). */
export type OporPopoverSize = 'sm' | 'md';

/**
 * Popover: a small non-modal dialog anchored to its trigger: a schedule picker, a short form, an explanation with a
 * link. Behaviour in OporPopoverPrimitive. Open it with `[oporPopoverTrigger]` on its button, or bind `[(isOpen)]` (it
 * then opens from `anchor`, else the element just before it).
 *
 * - Focus moves in on open: to `[autofocus]` / `[data-autofocus]`, else the first control (not the close button).
 *   Escape, a click outside or Tab out closes it; focus goes back to the trigger (Tab out moves on from it).
 * - `title` draws a compact head and names the dialog; without a title give it `label`. The title is a heading of the
 *   section level where the popover sits (`OPOR_SECTION_LEVEL`: h3 in a Modal, else h2). `hasClose` (default true)
 *   adds a close button in the head.
 * - `side` bottom (default), top, start, end and `align` start (default), center, end; it flips when there is no room.
 * - `size`: `md` 320px (default) or `sm` 200px; inside a Toggletip, 280px. For a list of actions use Menu; for a short explanation next to a
 *   label, Toggletip.
 *
 * ```html
 * <button opor-button [oporPopoverTrigger]="pop">Schedule</button>
 * <opor-popover #pop="oporPopover" title="Schedule">…</opor-popover>
 * ```
 */
@Component({
  selector: 'opor-popover',
  exportAs: 'oporPopover',
  imports: [OporPopoverPanelPrimitive, OporIconButton, OporIcon],
  hostDirectives: [
    {
      directive: OporPopoverPrimitive,
      inputs: ['isOpen', 'title', 'label', 'labelledBy', 'hasClose', 'side', 'align', 'anchor'],
      outputs: ['isOpenChange'],
    },
  ],
  template: `
    <ng-template #panel>
      <div class="panel" oporPopoverPanelPrimitive [attr.data-size]="size()" [attr.data-toggletip]="inToggletip ? '' : null">
        @if (popover.title() || popover.hasClose()) {
          <div class="head" data-opor-popover-head>
            @if (popover.title()) {
              @switch (titleLevel()) {
                @case (3) { <h3 class="title" [id]="popover.titleId">{{ popover.title() }}</h3> }
                @case (4) { <h4 class="title" [id]="popover.titleId">{{ popover.title() }}</h4> }
                @case (5) { <h5 class="title" [id]="popover.titleId">{{ popover.title() }}</h5> }
                @case (6) { <h6 class="title" [id]="popover.titleId">{{ popover.title() }}</h6> }
                @default { <h2 class="title" [id]="popover.titleId">{{ popover.title() }}</h2> }
              }
            }
            @if (popover.hasClose()) {
              <button
                opor-icon-button
                class="close"
                size="sm"
                data-opor-own
                [label]="popover.messages().close"
                [hasTooltip]="false"
                [attr.lang]="popover.langAttribute()"
                (click)="popover.close(true)"
              >
                <svg opor-icon name="x" slot="icon"></svg>
              </button>
            }
          </div>
        }
        <div class="body"><ng-content /></div>
      </div>
    </ng-template>
  `,
  styleUrl: './popover.scss',
  encapsulation: ViewEncapsulation.Emulated,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'opor-popover' },
})
export class OporPopover implements OporTriggerTarget {
  readonly size = input<OporPopoverSize>('md');

  protected readonly popover = inject(OporPopoverPrimitive);
  /** Inside a Toggletip it takes the Toggletip's width (`size.popover.toggletip`) unless it is `sm`. */
  protected readonly inToggletip = !!inject(OporToggletipPrimitive, { optional: true, skipSelf: true });
  private readonly panel = viewChild.required<TemplateRef<unknown>>('panel');
  /** The title's heading level: the section level where the popover sits (`OPOR_SECTION_LEVEL`), else 2. */
  protected readonly titleLevel = oporSectionLevel(() => undefined);

  /** Whether it is open, on screen. */
  readonly isShown = this.popover.isShown;
  readonly panelId = this.popover.panelId;
  /** The button registered by `[oporPopoverTrigger]`. */
  readonly trigger = this.popover.trigger;

  constructor() {
    this.popover.useTemplate(() => this.panel());
  }

  /** Opens it as the person would (emits `isOpenChange`). */
  show(): void {
    this.popover.show();
  }

  /** Closes it as the person would (emits `isOpenChange`); `restoreFocus` puts focus back on the trigger. */
  close(restoreFocus = true): void {
    this.popover.close(restoreFocus);
  }
}

/**
 * Put it on the button that opens a Popover: `<button opor-button [oporPopoverTrigger]="pop">`. It sets
 * aria-haspopup="dialog", aria-expanded and aria-controls; a click toggles it; ArrowDown and ArrowUp open it.
 */
@Directive({
  selector: '[oporPopoverTrigger]',
  exportAs: 'oporPopoverTrigger',
  hostDirectives: [{ directive: OporPopoverTriggerPrimitive, inputs: ['oporPopoverTriggerPrimitive: oporPopoverTrigger'] }],
})
export class OporPopoverTrigger {}

/**
 * Toggletip: an Info button that opens a short explanation in a Popover ("About Preview"). For text that explains
 * something next to it and may hold a link: it opens on click, Enter or Space, works on touch and stays until Escape, a
 * click outside or Tab out (a Tooltip only shows on hover and focus, and holds no links). `label` names the button and
 * the popover. On open focus moves onto the text, so screen readers read it; Escape gives it back to the button. A
 * click on the button does not reach a clickable row around it. `side`, `align` and `size` as in Popover;
 * `[(isOpen)]` is its open state.
 *
 * ```html
 * Preview <opor-toggletip label="About Preview">Runs the workflow on a sample of 1,000 rows.</opor-toggletip>
 * ```
 */
@Component({
  selector: 'opor-toggletip',
  exportAs: 'oporToggletip',
  imports: [OporIconButton, OporIcon, OporPopover, OporPopoverTrigger],
  hostDirectives: [{ directive: OporToggletipPrimitive, inputs: ['label', 'isOpen'], outputs: ['isOpenChange'] }],
  template: `
    <button opor-icon-button size="xs" [label]="tip.label()" [hasTooltip]="false" [oporPopoverTrigger]="pop" (click)="$event.stopPropagation()">
      <svg opor-icon name="info" slot="icon"></svg>
    </button>
    <opor-popover
      #pop="oporPopover"
      [label]="tip.label()"
      [side]="side()"
      [align]="align()"
      [size]="size()"
      [hasClose]="false"
      [isOpen]="tip.isShown()"
      (isOpenChange)="tip.setOpen($event)"
    >
      <div class="text" tabindex="-1" data-autofocus><ng-content /></div>
    </opor-popover>
  `,
  styleUrl: './toggletip.scss',
  encapsulation: ViewEncapsulation.Emulated,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'opor-toggletip' },
})
export class OporToggletip {
  readonly side = input<OporSide>('bottom');
  readonly align = input<OporAlign>('start');
  readonly size = input<OporPopoverSize>('md');

  protected readonly tip = inject(OporToggletipPrimitive);
}
