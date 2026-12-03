import { ChangeDetectionStrategy, Component, Directive, type TemplateRef, ViewEncapsulation, booleanAttribute, computed, inject, input, viewChild } from '@angular/core';
import { oporWarnUnknownTone } from '@opor/primitives/core';
import {
  OporMenuGroupPrimitive,
  OporMenuItemPrimitive,
  OporMenuPanelPrimitive,
  OporMenuPrimitive,
  type OporMenuTarget,
  OporMenuTriggerPrimitive,
} from '@opor/primitives/menu';
import { OporIcon } from '@opor/ui/internal';

/** The colour of an item's icon: green fine, amber attention, red broken, violet the agent or AI, blue informative. */
export type OporMenuItemTone = 'green' | 'amber' | 'red' | 'violet' | 'blue';
const ITEM_TONES: readonly string[] = ['green', 'amber', 'red', 'violet', 'blue'];

/**
 * Menu: a small layer of actions that opens from a button (W3C APG menu button; behaviour in OporMenuPrimitive). Open
 * it with `[oporMenuTrigger]` on its button, or bind `[(isOpen)]` (it then opens from `anchor`, else the element just
 * before it, or at the point `at`).
 *
 * - Keyboard: focus goes to the first item (ArrowUp on the button: the last one); the arrows move, wrapping; Home, End
 *   and letters jump; Escape closes and gives focus back to the button; Tab closes and moves on. A click outside
 *   closes it. Picking an item closes it (`hasCloseOnSelect`, default true). Disabled items stay reachable.
 * - `side` bottom (default), top, start, end and `align` start (default), center, end; it flips when there is no
 *   room, stays in the window and follows its button on scroll.
 * - `orientation="both"`: left and right move too. `columns` > 1 with an `opor-menu-grid`: a grid of tiles (the apps
 *   launcher), the arrows move in two dimensions.
 * - It is as wide as its longest item, at least 200px. For a form or an explanation, use Popover.
 *
 * ```html
 * <button opor-button [oporMenuTrigger]="menu">Actions</button>
 * <opor-menu #menu="oporMenu"><button opor-menu-item>Rename</button></opor-menu>
 * ```
 */
@Component({
  selector: 'opor-menu',
  exportAs: 'oporMenu',
  imports: [OporMenuPanelPrimitive],
  hostDirectives: [
    {
      directive: OporMenuPrimitive,
      inputs: ['isOpen', 'side', 'align', 'at', 'anchor', 'orientation', 'columns', 'hasCloseOnSelect', 'label', 'labelledBy'],
      outputs: ['isOpenChange'],
    },
  ],
  template: `
    <ng-template #panel>
      <div class="panel" oporMenuPanelPrimitive>
        <ng-content />
      </div>
    </ng-template>
  `,
  styleUrl: './menu.scss',
  encapsulation: ViewEncapsulation.Emulated,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'opor-menu' },
})
export class OporMenu implements OporMenuTarget {
  private readonly menu = inject(OporMenuPrimitive);
  private readonly panel = viewChild.required<TemplateRef<unknown>>('panel');

  /** Whether it is open, on screen. */
  readonly isShown = this.menu.isShown;
  readonly panelId = this.menu.panelId;
  /** The button registered by `[oporMenuTrigger]`. */
  readonly trigger = this.menu.trigger;

  constructor() {
    this.menu.useTemplate(() => this.panel());
  }

  /** Opens it as the person would (emits `isOpenChange`). */
  show(): void {
    this.menu.show();
  }

  /** Closes it as the person would (emits `isOpenChange`); `restoreFocus` puts focus back on the button. */
  close(restoreFocus = true): void {
    this.menu.close(restoreFocus);
  }

  /** Focuses the last item. */
  focusLast(): void {
    this.menu.focusLast();
  }
}

/**
 * Put it on the button that opens a Menu: `<button opor-button [oporMenuTrigger]="menu">`. It sets aria-haspopup,
 * aria-expanded and aria-controls; a click toggles the menu; ArrowDown opens it on the first item, ArrowUp on the last.
 */
@Directive({
  selector: '[oporMenuTrigger]',
  exportAs: 'oporMenuTrigger',
  hostDirectives: [{ directive: OporMenuTriggerPrimitive, inputs: ['oporMenuTriggerPrimitive: oporMenuTrigger'] }],
})
export class OporMenuTrigger {}

/**
 * MenuItem: one action of a Menu, on a native `<button>`. The icon goes in `[slot=icon-start]`; `tone` colours it.
 * `isDanger` writes the item in the destructive colour (Delete, Remove). `hint` is short text at the end (a shortcut).
 * `isChecked` (true / false) makes it a choice with a check (`selection` radio, the default, or checkbox).
 * `isCurrent` marks the one you are on (aria-current: a fill and an edge, medium weight and a check at the end, never
 * a bar on its side). `isTile`: the
 * stacked look of an item in an `opor-menu-grid`. Outside a Menu it is a plain button.
 */
@Component({
  selector: 'button[opor-menu-item]',
  exportAs: 'oporMenuItem',
  imports: [OporIcon],
  hostDirectives: [{ directive: OporMenuItemPrimitive, inputs: ['isChecked', 'selection', 'isCurrent', 'disabled'] }],
  template: `
    @if (item.isChecked() !== undefined) {
      <span class="start" data-opor-own aria-hidden="true">
        @if (item.isChecked()) {
          <svg opor-icon name="check" class="check"></svg>
        }
      </span>
    } @else {
      <span class="start slot" data-opor-own aria-hidden="true"><ng-content select="[slot=icon-start]" /></span>
    }
    <span class="label"><ng-content /></span>
    @if (hint()) {
      <span class="hint">{{ hint() }}</span>
    }
    @if (item.isCurrent() && item.isChecked() === undefined && !isTile()) {
      <svg opor-icon name="check" class="current" data-opor-own></svg>
    }
  `,
  styleUrl: './menu-item.scss',
  encapsulation: ViewEncapsulation.Emulated,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'opor-menu-item',
    '[attr.data-tone]': 'tone() ?? null',
    '[attr.data-danger]': 'isDanger() ? "" : null',
    '[attr.data-tile]': 'isTile() ? "" : null',
  },
})
export class OporMenuItem {
  /** Short text at the end of the row (a shortcut, a count). */
  readonly hint = input<string | null | undefined>(undefined);
  /** The colour of the icon. */
  readonly tone = input<OporMenuItemTone | undefined>(undefined);
  /** A destructive action: the item in the destructive colour. */
  readonly isDanger = input(false, { transform: booleanAttribute });
  /** The stacked look of an item in a grid (an icon over its label). */
  readonly isTile = input(false, { transform: booleanAttribute });

  protected readonly item = inject(OporMenuItemPrimitive);

  constructor() {
    const tone = computed(() => this.tone() ?? 'green');
    oporWarnUnknownTone('A MenuItem', tone, ITEM_TONES);
  }
}

/** MenuGroup: a few items under a small heading ("Charts"), read as a group named by it. `label` is required. */
@Component({
  selector: 'opor-menu-group',
  exportAs: 'oporMenuGroup',
  hostDirectives: [{ directive: OporMenuGroupPrimitive, inputs: ['label'] }],
  template: `<div class="heading" role="presentation" [id]="group.labelId">{{ group.label() }}</div><ng-content />`,
  styleUrl: './menu-group.scss',
  encapsulation: ViewEncapsulation.Emulated,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'opor-menu-group' },
})
export class OporMenuGroup {
  protected readonly group = inject(OporMenuGroupPrimitive);
}

/**
 * MenuLabel: a heading on its own, for a note at the top of a menu that heads no items. Hidden from screen readers (a
 * menu holds only items): to head a set of items use MenuGroup, which names the group.
 */
@Component({
  selector: 'opor-menu-label',
  exportAs: 'oporMenuLabel',
  template: '<ng-content />',
  styleUrl: './menu-label.scss',
  encapsulation: ViewEncapsulation.Emulated,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'opor-menu-label', 'aria-hidden': 'true' },
})
export class OporMenuLabel {}

/** MenuSeparator: a line between groups of items. */
@Component({
  selector: 'opor-menu-separator',
  exportAs: 'oporMenuSeparator',
  template: '',
  styleUrl: './menu-separator.scss',
  encapsulation: ViewEncapsulation.Emulated,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'opor-menu-separator', role: 'separator' },
})
export class OporMenuSeparator {}

/** MenuGrid: lays the items of a Menu out in its `columns` (tiles: `isTile` on each item). */
@Component({
  selector: 'opor-menu-grid',
  exportAs: 'oporMenuGrid',
  template: '<ng-content />',
  styleUrl: './menu-grid.scss',
  encapsulation: ViewEncapsulation.Emulated,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'opor-menu-grid', role: 'none', '[style.--_columns]': 'columns()' },
})
export class OporMenuGrid {
  private readonly menu = inject(OporMenuPrimitive, { optional: true });
  protected readonly columns = computed(() => Math.max(1, this.menu?.columns() ?? 2));
}
